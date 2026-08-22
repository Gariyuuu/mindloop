"use server";

import { db } from "@/db";
import { studySets, terms, sourceDocuments, questions, summaries } from "@/db/schema";
import { getOrCreateUser } from "@/lib/auth";
import { AIProvider } from "@/lib/ai/provider";
import { embeddingsAvailable, embedTermTexts } from "@/lib/ai/embeddings";
import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

export type GenerationSettings = {
  depth: "quick" | "normal" | "detailed" | "comprehensive";
  priority: "everything" | "most_testable" | "definitions" | "conceptual" | "formulas" | "dates_facts";
  cardCount: "ai_decide" | 20 | 50 | 100 | number;
  difficulty: "basic" | "college" | "advanced";
};

const DEFAULT_SETTINGS: GenerationSettings = {
  depth: "normal",
  priority: "most_testable",
  cardCount: "ai_decide",
  difficulty: "college",
};

async function dedupeTermsByAlias<T extends { term: string; aliases: string[] }>(items: T[]): Promise<T[]> {
  const seen = new Map<string, T>();
  for (const item of items) {
    const key = item.term.trim().toLowerCase();
    const aliasKeys = item.aliases.map((a) => a.trim().toLowerCase());
    const existingKey = [...seen.keys()].find((k) => k === key || aliasKeys.includes(k));
    if (existingKey) continue;
    seen.set(key, item);
  }
  return [...seen.values()];
}

function deriveFallbackTitle(text: string): string {
  const firstLine = text.trim().split("\n")[0].trim();
  const snippet = firstLine.length > 4 ? firstLine : text.trim();
  return snippet.length > 60 ? `${snippet.slice(0, 60).trimEnd()}…` : snippet || "Untitled study set";
}

function friendlyAiErrorMessage(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err);
  if (/credit balance|billing|quota/i.test(raw)) {
    return "The AI provider's account is out of credits. Add credits or switch AI_PROVIDER, then retry.";
  }
  if (/rate limit/i.test(raw)) {
    return "The AI provider is rate-limiting requests right now. Wait a moment and retry.";
  }
  if (/api key|unauthorized|401/i.test(raw)) {
    return "The AI provider API key is missing or invalid. Check your environment variables.";
  }
  return "Generation failed. This has been logged — you can retry, or edit your material and try again.";
}

/** The real, named phases runGenerationPipeline walks through, in order. Mirrored on the client to pick a ThinkingOrb state. */
export type GenerationPhase = "extract" | "dedupe" | "quality_check" | "embed";

async function setPhase(setId: string, phase: GenerationPhase) {
  await db.update(studySets).set({ currentPhase: phase }).where(eq(studySets.id, setId));
}

/** Runs extraction + quality-control + persistence against an existing (pending or failed) study set row. */
async function runGenerationPipeline(setId: string, text: string, settings: GenerationSettings, titleOverride?: string) {
  try {
    await setPhase(setId, "extract");
    const extraction = await AIProvider.extractStudySet({
      text,
      depth: settings.depth,
      priority: settings.priority,
      cardCount: settings.cardCount,
      difficulty: settings.difficulty,
    });

    await setPhase(setId, "dedupe");
    const deduped = await dedupeTermsByAlias(extraction.terms);

    // Quality control pass — flag + auto-fix vague/duplicate cards before persisting.
    await setPhase(setId, "quality_check");
    const qc = await AIProvider.qualityCheckTerms(deduped.map((t) => ({ term: t.term, definition: t.definition, example: t.example })));
    const fixByTerm = new Map(qc.issues.map((i) => [i.termOrPrompt, i.fix]));

    if (deduped.length === 0) {
      throw new Error("The AI couldn't extract any study material from this text. Try pasting more detailed notes.");
    }

    const insertedTerms = await db
      .insert(terms)
      .values(
        deduped.map((t, i) => ({
          studySetId: setId,
          term: t.term,
          definition: fixByTerm.get(t.term) ?? t.definition,
          matchText: t.matchText,
          example: t.example,
          aliases: t.aliases,
          relatedConcepts: t.relatedConcepts,
          topic: t.topic,
          difficulty: t.difficulty,
          importance: t.importance,
          position: i,
          sourceExcerpt: t.sourceExcerpt,
        }))
      )
      .returning({ id: terms.id, term: terms.term, definition: terms.definition });

    // Best-effort: only runs when OPENAI_API_KEY is configured. Powers
    // semantic tutor retrieval; the tutor works fine without it via keyword
    // search, so a failure here must never fail the whole generation.
    if (embeddingsAvailable()) {
      await setPhase(setId, "embed");
      const vectors = await embedTermTexts(insertedTerms.map((t) => `${t.term}: ${t.definition}`));
      if (vectors) {
        await Promise.all(
          insertedTerms.map((t, i) => db.update(terms).set({ embedding: vectors[i] }).where(eq(terms.id, t.id)))
        );
      }
    }

    await db
      .update(studySets)
      .set({ title: titleOverride ?? extraction.suggestedTitle, status: "ready", lastError: null, currentPhase: null })
      .where(eq(studySets.id, setId));
  } catch (err) {
    const message = friendlyAiErrorMessage(err);
    const current = await db.query.studySets.findFirst({ where: eq(studySets.id, setId) });
    const fallbackTitle = current?.title === "Generating…" ? deriveFallbackTitle(text) : undefined;
    await db
      .update(studySets)
      .set({ status: "failed", lastError: message, currentPhase: null, ...(fallbackTitle ? { title: fallbackTitle } : {}) })
      .where(eq(studySets.id, setId));
    throw new Error(message);
  }

  revalidatePath("/library");
  revalidatePath("/home");
  revalidatePath(`/sets/${setId}`);
}

/** Fast insert only — no AI call. Returns the pending set's id immediately so a
 *  client can start polling getStudySetPhase() before the slow pipeline runs. */
export async function createPendingStudySet(input: {
  title?: string;
  subjectId?: string;
  unitId?: string;
  sourceDocumentId?: string;
  settings?: Partial<GenerationSettings>;
}) {
  const user = await getOrCreateUser();
  const settings: GenerationSettings = { ...DEFAULT_SETTINGS, ...input.settings };

  const [pendingSet] = await db
    .insert(studySets)
    .values({
      userId: user.id,
      subjectId: input.subjectId,
      unitId: input.unitId,
      sourceDocumentId: input.sourceDocumentId,
      title: input.title ?? "Generating…",
      status: "generating",
      generationSettings: settings,
    })
    .returning();

  return { id: pendingSet.id, settings };
}

/** Runs the slow AI pipeline against an already-created pending set (see createPendingStudySet). */
export async function runGenerationPipelineAction(
  setId: string,
  text: string,
  settings: GenerationSettings,
  titleOverride?: string
) {
  await runGenerationPipeline(setId, text, settings, titleOverride);
}

/** Poll target while status === "generating" — returns the real current phase, or null once done/not started. */
export async function getStudySetPhase(studySetId: string): Promise<GenerationPhase | null> {
  const set = await db.query.studySets.findFirst({ where: eq(studySets.id, studySetId) });
  return (set?.currentPhase as GenerationPhase | null) ?? null;
}

/** Core pipeline: text -> AI extraction -> quality pass -> persisted study set. Shared by paste-text and document flows. */
export async function generateStudySetFromText(input: {
  text: string;
  title?: string;
  subjectId?: string;
  unitId?: string;
  sourceDocumentId?: string;
  settings?: Partial<GenerationSettings>;
}) {
  const { id, settings } = await createPendingStudySet(input);
  await runGenerationPipeline(id, input.text, settings, input.title);
  return id;
}

/** Retries generation for a study set that previously failed, reusing its original source document and settings. */
export async function retryStudySetGeneration(studySetId: string) {
  const user = await getOrCreateUser();
  const set = await db.query.studySets.findFirst({
    where: and(eq(studySets.id, studySetId), eq(studySets.userId, user.id)),
    with: { sourceDocument: true },
  });
  if (!set) throw new Error("Study set not found");
  if (!set.sourceDocument) throw new Error("No source material to regenerate from. Create a new set instead.");

  const settings: GenerationSettings = { ...DEFAULT_SETTINGS, ...(set.generationSettings as Partial<GenerationSettings> | null) };
  await db.update(studySets).set({ status: "generating", lastError: null }).where(eq(studySets.id, studySetId));
  await runGenerationPipeline(studySetId, set.sourceDocument.rawText, settings);
}

export async function createStudySetFromDocument(input: {
  sourceDocumentId: string;
  title?: string;
  subjectId?: string;
  unitId?: string;
  settings?: Partial<GenerationSettings>;
}) {
  const user = await getOrCreateUser();
  const doc = await db.query.sourceDocuments.findFirst({
    where: and(eq(sourceDocuments.id, input.sourceDocumentId), eq(sourceDocuments.userId, user.id)),
  });
  if (!doc) throw new Error("Source document not found");

  const setId = await generateStudySetFromText({
    text: doc.rawText,
    title: input.title ?? doc.title,
    subjectId: input.subjectId,
    unitId: input.unitId,
    sourceDocumentId: doc.id,
    settings: input.settings,
  });
  redirect(`/sets/${setId}`);
}

export async function createStudySetFromSummary(input: { summaryId: string; subjectId?: string; unitId?: string }) {
  const user = await getOrCreateUser();
  const summary = await db.query.summaries.findFirst({
    where: and(eq(summaries.id, input.summaryId), eq(summaries.userId, user.id)),
  });
  if (!summary) throw new Error("Summary not found");

  const setId = await generateStudySetFromText({
    text: summary.content,
    sourceDocumentId: summary.sourceDocumentId,
    subjectId: input.subjectId,
    unitId: input.unitId,
  });
  redirect(`/sets/${setId}`);
}

export async function deleteStudySet(studySetId: string) {
  const user = await getOrCreateUser();
  await db.delete(studySets).where(and(eq(studySets.id, studySetId), eq(studySets.userId, user.id)));
  revalidatePath("/library");
}

export async function toggleFavoriteSet(studySetId: string, next: boolean) {
  const user = await getOrCreateUser();
  await db
    .update(studySets)
    .set({ isFavorite: next })
    .where(and(eq(studySets.id, studySetId), eq(studySets.userId, user.id)));
  revalidatePath("/library");
}

export async function updateTerm(termId: string, patch: Partial<{
  term: string;
  definition: string;
  example: string | null;
  notes: string | null;
  topic: string | null;
  difficulty: string;
  isStarred: boolean;
}>) {
  const [row] = await db.update(terms).set(patch).where(eq(terms.id, termId)).returning();
  if (row) revalidatePath(`/sets/${row.studySetId}`);
}

export async function deleteTerm(termId: string) {
  const [row] = await db.delete(terms).where(eq(terms.id, termId)).returning();
  if (row) revalidatePath(`/sets/${row.studySetId}`);
}

export async function addTerm(studySetId: string, input: { term: string; definition: string; example?: string }) {
  const existingCount = await db.query.terms.findMany({ where: eq(terms.studySetId, studySetId) });
  const [row] = await db
    .insert(terms)
    .values({
      studySetId,
      term: input.term,
      definition: input.definition,
      example: input.example ?? null,
      position: existingCount.length,
    })
    .returning();
  revalidatePath(`/sets/${studySetId}`);
  return row;
}

export async function regenerateTermExample(termId: string) {
  const term = await db.query.terms.findFirst({ where: eq(terms.id, termId) });
  if (!term) throw new Error("Term not found");
  const set = await db.query.studySets.findFirst({ where: eq(studySets.id, term.studySetId) });
  const source = set?.sourceDocumentId
    ? await db.query.sourceDocuments.findFirst({ where: eq(sourceDocuments.id, set.sourceDocumentId) })
    : null;

  const example = await AIProvider.regenerateExample({
    term: term.term,
    definition: term.definition,
    sourceText: source?.rawText ?? term.definition,
  });
  await db.update(terms).set({ example }).where(eq(terms.id, termId));
  revalidatePath(`/sets/${term.studySetId}`);
  return example;
}

export async function regenerateTermDefinition(termId: string) {
  const term = await db.query.terms.findFirst({ where: eq(terms.id, termId) });
  if (!term) throw new Error("Term not found");
  const set = await db.query.studySets.findFirst({ where: eq(studySets.id, term.studySetId) });
  const source = set?.sourceDocumentId
    ? await db.query.sourceDocuments.findFirst({ where: eq(sourceDocuments.id, set.sourceDocumentId) })
    : null;

  const definition = await AIProvider.regenerateDefinition({ term: term.term, sourceText: source?.rawText ?? term.term });
  await db.update(terms).set({ definition }).where(eq(terms.id, termId));
  revalidatePath(`/sets/${term.studySetId}`);
  return definition;
}

/** Generates (or regenerates) practice questions for a study set's Test mode. */
export async function generateQuestionsForSet(studySetId: string, options: {
  count: number;
  types: string[];
  difficulty: string;
  focus?: string;
}) {
  const set = await db.query.studySets.findFirst({ where: eq(studySets.id, studySetId) });
  if (!set) throw new Error("Study set not found");
  const setTerms = await db.query.terms.findMany({ where: eq(terms.studySetId, studySetId) });
  const source = set.sourceDocumentId
    ? await db.query.sourceDocuments.findFirst({ where: eq(sourceDocuments.id, set.sourceDocumentId) })
    : null;

  const termsSummary = setTerms.map((t) => `- ${t.term}: ${t.definition}`).join("\n");
  const generated = await AIProvider.generateQuestions({
    sourceText: source?.rawText ?? termsSummary,
    termsSummary,
    count: options.count,
    types: options.types,
    difficulty: options.difficulty,
    focus: options.focus,
  });

  const termByName = new Map(setTerms.map((t) => [t.term.toLowerCase(), t.id]));
  const rows = generated.map((q) => ({
    studySetId,
    termId: q.relatedTerm ? termByName.get(q.relatedTerm.toLowerCase()) ?? null : null,
    type: q.type,
    prompt: q.prompt,
    choices: q.choices,
    answer: q.answer,
    explanation: q.explanation,
    difficulty: q.difficulty,
    topic: q.topic,
    sourceExcerpt: q.sourceExcerpt,
  }));

  const inserted = rows.length ? await db.insert(questions).values(rows).returning() : [];
  return inserted;
}
