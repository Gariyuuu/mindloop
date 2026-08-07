"use server";

import { db } from "@/db";
import { summaries, sourceDocuments } from "@/db/schema";
import { getOrCreateUser } from "@/lib/auth";
import { AIProvider } from "@/lib/ai/provider";
import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";

export type SummaryStyle = "quick" | "standard" | "detailed" | "cram" | "sections" | "simple";

export async function generateSummary(sourceDocumentId: string, style: SummaryStyle) {
  const user = await getOrCreateUser();
  const doc = await db.query.sourceDocuments.findFirst({
    where: and(eq(sourceDocuments.id, sourceDocumentId), eq(sourceDocuments.userId, user.id)),
  });
  if (!doc) throw new Error("Source document not found");

  const result = await AIProvider.summarizeContent({ text: doc.rawText, style });

  const [row] = await db
    .insert(summaries)
    .values({
      userId: user.id,
      sourceDocumentId: doc.id,
      style,
      content: result.markdown,
      sections: {
        keyIdeas: result.keyIdeas.join("\n"),
        importantTerms: result.importantTerms.map((t) => `${t.term}: ${t.definition}`).join("\n"),
        formulas: result.formulas.join("\n"),
        importantDatesOrPeople: result.importantDatesOrPeople.join("\n"),
        causeAndEffect: result.causeAndEffect.join("\n"),
        commonConfusions: result.commonConfusions.join("\n"),
        likelyExamTopics: result.likelyExamTopics.join("\n"),
      },
    })
    .returning();

  revalidatePath(`/documents/${doc.id}`);
  return row;
}

export async function updateSummaryContent(summaryId: string, content: string) {
  const user = await getOrCreateUser();
  await db
    .update(summaries)
    .set({ content })
    .where(and(eq(summaries.id, summaryId), eq(summaries.userId, user.id)));
}
