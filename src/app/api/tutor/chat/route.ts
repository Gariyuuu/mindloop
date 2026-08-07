import { NextResponse } from "next/server";
import { getOrCreateUser } from "@/lib/auth";
import { db } from "@/db";
import { studySets, sourceDocuments, terms } from "@/db/schema";
import { and, cosineDistance, desc, eq, isNotNull, sql } from "drizzle-orm";
import { AIProvider, type TutorContext } from "@/lib/ai/provider";
import { embedQuery, embeddingsAvailable } from "@/lib/ai/embeddings";
import type { ModelMessage } from "ai";

export const maxDuration = 60;

/** Simple keyword-overlap retrieval: picks the terms most relevant to the latest
 * user message instead of dumping the whole study set into every request.
 * Fallback for study sets without embeddings (no OPENAI_API_KEY configured
 * at generation time, or a set generated before embeddings existed). */
function retrieveRelevantTermsByKeyword<T extends { term: string; definition: string; topic: string | null }>(
  allTerms: T[],
  query: string,
  limit = 25
): T[] {
  if (allTerms.length <= limit) return allTerms;
  const queryWords = new Set(query.toLowerCase().split(/\W+/).filter((w) => w.length > 3));
  const scored = allTerms.map((t) => {
    const haystack = `${t.term} ${t.definition} ${t.topic ?? ""}`.toLowerCase();
    const score = [...queryWords].filter((w) => haystack.includes(w)).length;
    return { t, score };
  });
  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, limit).map((s) => s.t);
}

/** Real semantic retrieval via pgvector cosine similarity, used whenever the
 * study set has embedded terms. Falls back to null (caller uses keyword
 * search instead) if embedding the query fails for any reason. */
async function retrieveRelevantTermsByEmbedding(studySetId: string, query: string, limit = 25) {
  const queryEmbedding = await embedQuery(query);
  if (!queryEmbedding) return null;

  const similarity = sql<number>`1 - (${cosineDistance(terms.embedding, queryEmbedding)})`;
  return db
    .select({
      term: terms.term,
      definition: terms.definition,
      example: terms.example,
      sourceSection: terms.sourceSection,
      topic: terms.topic,
    })
    .from(terms)
    .where(and(eq(terms.studySetId, studySetId), isNotNull(terms.embedding)))
    .orderBy(desc(similarity))
    .limit(limit);
}

export async function POST(req: Request) {
  const user = await getOrCreateUser();
  const body = (await req.json()) as {
    studySetId?: string;
    documentId?: string;
    messages: { role: "user" | "assistant"; content: string }[];
    allowOutsideKnowledge?: boolean;
  };

  let context: TutorContext = { studySetTitle: "General studying", terms: [] };

  if (body.studySetId) {
    const set = await db.query.studySets.findFirst({
      where: and(eq(studySets.id, body.studySetId), eq(studySets.userId, user.id)),
      with: { terms: true },
    });
    if (!set) return NextResponse.json({ error: "Study set not found" }, { status: 404 });

    const lastUserMessage = [...body.messages].reverse().find((m) => m.role === "user")?.content ?? "";
    const hasEmbeddings = embeddingsAvailable() && set.terms.some((t) => t.embedding);
    const relevant = hasEmbeddings
      ? (await retrieveRelevantTermsByEmbedding(set.id, lastUserMessage)) ?? retrieveRelevantTermsByKeyword(set.terms, lastUserMessage)
      : retrieveRelevantTermsByKeyword(set.terms, lastUserMessage);

    context = {
      studySetTitle: set.title,
      terms: relevant.map((t) => ({ term: t.term, definition: t.definition, example: t.example, sourceSection: t.sourceSection })),
    };
  } else if (body.documentId) {
    const doc = await db.query.sourceDocuments.findFirst({
      where: and(eq(sourceDocuments.id, body.documentId), eq(sourceDocuments.userId, user.id)),
    });
    if (!doc) return NextResponse.json({ error: "Document not found" }, { status: 404 });
    context = { studySetTitle: doc.title, terms: [], sourceExcerpt: doc.rawText.slice(0, 6000) };
  }

  const messages: ModelMessage[] = body.messages.map((m) => ({ role: m.role, content: m.content }));

  const result = AIProvider.streamTutorChat({
    messages,
    context,
    allowOutsideKnowledge: Boolean(body.allowOutsideKnowledge),
  });

  return result.toTextStreamResponse();
}
