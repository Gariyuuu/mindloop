import {
  pgTable,
  text,
  timestamp,
  integer,
  real,
  boolean,
  jsonb,
  pgEnum,
  index,
  uniqueIndex,
  vector,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { nanoid } from "nanoid";

const id = () =>
  text("id")
    .primaryKey()
    .$defaultFn(() => nanoid());

const timestamps = {
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .notNull()
    .$onUpdate(() => new Date()),
};

// ---------------------------------------------------------------------------
// Users — mirrors Clerk users. Row is created/updated via Clerk webhook.
// ---------------------------------------------------------------------------
export const users = pgTable("users", {
  id: id(),
  clerkId: text("clerk_id").notNull().unique(),
  email: text("email"),
  name: text("name"),
  imageUrl: text("image_url"),
  soundEnabled: boolean("sound_enabled").default(true).notNull(),
  animationsEnabled: boolean("animations_enabled").default(true).notNull(),
  theme: text("theme").default("system").notNull(),
  aiProvider: text("ai_provider").default("anthropic").notNull(),
  defaultStudyMode: text("default_study_mode").default("flashcards").notNull(),
  defaultTestLength: integer("default_test_length").default(20).notNull(),
  defaultDifficulty: text("default_difficulty").default("mixed").notNull(),
  currentStreak: integer("current_streak").default(0).notNull(),
  longestStreak: integer("longest_streak").default(0).notNull(),
  lastStudiedAt: timestamp("last_studied_at", { withTimezone: true }),
  // Atomic claim flag so demo-content seeding runs exactly once per user
  // regardless of whether the JIT sync (getOrCreateUser) or the Clerk
  // webhook creates the row first.
  hasSeededDemo: boolean("has_seeded_demo").default(false).notNull(),
  ...timestamps,
});

// ---------------------------------------------------------------------------
// Subjects / Units — Subject -> Unit -> Study Set hierarchy
// ---------------------------------------------------------------------------
export const subjects = pgTable(
  "subjects",
  {
    id: id(),
    userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    color: text("color").default("violet").notNull(),
    icon: text("icon").default("book").notNull(),
    ...timestamps,
  },
  (t) => [index("subjects_user_idx").on(t.userId)]
);

export const units = pgTable(
  "units",
  {
    id: id(),
    subjectId: text("subject_id").notNull().references(() => subjects.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    position: integer("position").default(0).notNull(),
    ...timestamps,
  },
  (t) => [index("units_subject_idx").on(t.subjectId)]
);

export const examDates = pgTable(
  "exam_dates",
  {
    id: id(),
    userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    subjectId: text("subject_id").references(() => subjects.id, { onDelete: "cascade" }),
    unitId: text("unit_id").references(() => units.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    date: timestamp("date", { withTimezone: true }).notNull(),
    ...timestamps,
  },
  (t) => [index("exam_dates_user_idx").on(t.userId)]
);

// ---------------------------------------------------------------------------
// Source documents — the raw pasted text / uploaded file that material was
// generated from. Kept so every generated concept can cite back to it.
// ---------------------------------------------------------------------------
export const sourceDocuments = pgTable(
  "source_documents",
  {
    id: id(),
    userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    kind: text("kind").notNull(), // "pasted_text" | "pdf" | "txt" | "md" | "docx"
    rawText: text("raw_text").notNull(),
    // Array of { heading, startOffset, endOffset } detected during preprocessing.
    sections: jsonb("sections").$type<{ heading: string; start: number; end: number }[]>(),
    wordCount: integer("word_count").default(0).notNull(),
    pageCount: integer("page_count"),
    status: text("status").default("ready").notNull(), // reading|extracting|ready|failed
    error: text("error"),
    ...timestamps,
  },
  (t) => [index("source_documents_user_idx").on(t.userId)]
);

export const summaries = pgTable(
  "summaries",
  {
    id: id(),
    userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    sourceDocumentId: text("source_document_id")
      .notNull()
      .references(() => sourceDocuments.id, { onDelete: "cascade" }),
    style: text("style").notNull(), // quick|standard|detailed|cram|sections|simple
    content: text("content").notNull(), // markdown
    sections: jsonb("sections").$type<Record<string, string>>(), // key ideas, terms, etc.
    ...timestamps,
  },
  (t) => [index("summaries_doc_idx").on(t.sourceDocumentId)]
);

// ---------------------------------------------------------------------------
// Study sets
// ---------------------------------------------------------------------------
export const studySets = pgTable(
  "study_sets",
  {
    id: id(),
    userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    subjectId: text("subject_id").references(() => subjects.id, { onDelete: "set null" }),
    unitId: text("unit_id").references(() => units.id, { onDelete: "set null" }),
    sourceDocumentId: text("source_document_id").references(() => sourceDocuments.id, {
      onDelete: "set null",
    }),
    title: text("title").notNull(),
    description: text("description"),
    generationSettings: jsonb("generation_settings").$type<{
      depth: string;
      priority: string;
      cardCount: string | number;
      difficulty: string;
    }>(),
    status: text("status").default("ready").notNull(), // generating|ready|failed
    // Which real pipeline phase is currently running, while status ===
    // "generating" — extract|dedupe|quality_check|embed. Null once ready/
    // failed, or before generation has started writing phases at all.
    currentPhase: text("current_phase"),
    lastError: text("last_error"),
    isFavorite: boolean("is_favorite").default(false).notNull(),
    isDemo: boolean("is_demo").default(false).notNull(),
    ...timestamps,
  },
  (t) => [index("study_sets_user_idx").on(t.userId), index("study_sets_subject_idx").on(t.subjectId)]
);

// ---------------------------------------------------------------------------
// Terms (flashcard concepts) — the atomic unit of study material.
// ---------------------------------------------------------------------------
export const terms = pgTable(
  "terms",
  {
    id: id(),
    studySetId: text("study_set_id").notNull().references(() => studySets.id, { onDelete: "cascade" }),
    term: text("term").notNull(),
    definition: text("definition").notNull(),
    matchText: text("match_text"),
    example: text("example"),
    // OpenAI text-embedding-3-small (1536 dims). Null until an embedding-capable
    // key (OPENAI_API_KEY) is configured — the tutor falls back to keyword
    // retrieval when embeddings aren't available (see src/lib/ai/embeddings.ts).
    embedding: vector("embedding", { dimensions: 1536 }),
    notes: text("notes"),
    aliases: jsonb("aliases").$type<string[]>().default([]),
    relatedConcepts: jsonb("related_concepts").$type<string[]>().default([]),
    topic: text("topic"),
    difficulty: text("difficulty").default("medium").notNull(), // easy|medium|hard
    importance: integer("importance").default(3).notNull(), // 1-5
    position: integer("position").default(0).notNull(),
    isStarred: boolean("is_starred").default(false).notNull(),
    sourceSection: text("source_section"),
    sourceExcerpt: text("source_excerpt"),
    ...timestamps,
  },
  (t) => [index("terms_study_set_idx").on(t.studySetId)]
);

// ---------------------------------------------------------------------------
// Questions — for Test / Learn / Fill-in-blank / Written recall modes.
// ---------------------------------------------------------------------------
export const questionTypeEnum = pgEnum("question_type", [
  "multiple_choice",
  "true_false",
  "written",
  "fill_blank",
  "matching",
  "short_answer",
]);

export const questions = pgTable(
  "questions",
  {
    id: id(),
    studySetId: text("study_set_id").notNull().references(() => studySets.id, { onDelete: "cascade" }),
    termId: text("term_id").references(() => terms.id, { onDelete: "set null" }),
    type: questionTypeEnum("type").notNull(),
    prompt: text("prompt").notNull(),
    choices: jsonb("choices").$type<string[]>(),
    answer: text("answer").notNull(),
    explanation: text("explanation"),
    difficulty: text("difficulty").default("medium").notNull(),
    topic: text("topic"),
    sourceExcerpt: text("source_excerpt"),
    ...timestamps,
  },
  (t) => [index("questions_study_set_idx").on(t.studySetId)]
);

// ---------------------------------------------------------------------------
// Study sessions + responses — powers analytics, weak topics, streaks.
// ---------------------------------------------------------------------------
export const studySessions = pgTable(
  "study_sessions",
  {
    id: id(),
    userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    studySetId: text("study_set_id").references(() => studySets.id, { onDelete: "set null" }),
    mode: text("mode").notNull(), // flashcards|learn|test|match|blast|tutor|recall
    startedAt: timestamp("started_at", { withTimezone: true }).defaultNow().notNull(),
    endedAt: timestamp("ended_at", { withTimezone: true }),
    durationSeconds: integer("duration_seconds").default(0).notNull(),
    itemsSeen: integer("items_seen").default(0).notNull(),
    itemsCorrect: integer("items_correct").default(0).notNull(),
    score: real("score"),
    meta: jsonb("meta").$type<Record<string, unknown>>(),
    ...timestamps,
  },
  (t) => [index("study_sessions_user_idx").on(t.userId), index("study_sessions_set_idx").on(t.studySetId)]
);

export const responses = pgTable(
  "responses",
  {
    id: id(),
    sessionId: text("session_id").notNull().references(() => studySessions.id, { onDelete: "cascade" }),
    termId: text("term_id").references(() => terms.id, { onDelete: "cascade" }),
    questionId: text("question_id").references(() => questions.id, { onDelete: "cascade" }),
    isCorrect: boolean("is_correct").notNull(),
    userAnswer: text("user_answer"),
    responseTimeMs: integer("response_time_ms"),
    confidence: text("confidence"), // know|unsure|dont_know (flashcards)
    ...timestamps,
  },
  (t) => [index("responses_session_idx").on(t.sessionId), index("responses_term_idx").on(t.termId)]
);

// ---------------------------------------------------------------------------
// Mastery — per user+term rolling mastery level. Requires multiple correct
// reviews before advancing (never mastered after one correct answer).
// ---------------------------------------------------------------------------
export const masteryLevelEnum = pgEnum("mastery_level", [
  "new",
  "learning",
  "familiar",
  "strong",
  "mastered",
]);

export const masteryRecords = pgTable(
  "mastery_records",
  {
    id: id(),
    userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    termId: text("term_id").notNull().references(() => terms.id, { onDelete: "cascade" }),
    level: masteryLevelEnum("level").default("new").notNull(),
    correctStreak: integer("correct_streak").default(0).notNull(),
    totalCorrect: integer("total_correct").default(0).notNull(),
    totalAttempts: integer("total_attempts").default(0).notNull(),
    lastReviewedAt: timestamp("last_reviewed_at", { withTimezone: true }),
    ...timestamps,
  },
  (t) => [uniqueIndex("mastery_user_term_idx").on(t.userId, t.termId)]
);

// ---------------------------------------------------------------------------
// Favorites, high scores
// ---------------------------------------------------------------------------
export const favorites = pgTable(
  "favorites",
  {
    id: id(),
    userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    studySetId: text("study_set_id").notNull().references(() => studySets.id, { onDelete: "cascade" }),
    ...timestamps,
  },
  (t) => [uniqueIndex("favorites_user_set_idx").on(t.userId, t.studySetId)]
);

export const gameScores = pgTable(
  "game_scores",
  {
    id: id(),
    userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    studySetId: text("study_set_id").notNull().references(() => studySets.id, { onDelete: "cascade" }),
    mode: text("mode").notNull(), // match|blast
    variant: text("variant").notNull(), // e.g. "10_pairs", "60s", "3min", "endless"
    score: integer("score").notNull(),
    timeMs: integer("time_ms"),
    ...timestamps,
  },
  (t) => [index("game_scores_user_set_idx").on(t.userId, t.studySetId)]
);

// ---------------------------------------------------------------------------
// Relations
// ---------------------------------------------------------------------------
export const usersRelations = relations(users, ({ many }) => ({
  subjects: many(subjects),
  studySets: many(studySets),
  sourceDocuments: many(sourceDocuments),
}));

export const subjectsRelations = relations(subjects, ({ one, many }) => ({
  user: one(users, { fields: [subjects.userId], references: [users.id] }),
  units: many(units),
  studySets: many(studySets),
}));

export const unitsRelations = relations(units, ({ one, many }) => ({
  subject: one(subjects, { fields: [units.subjectId], references: [subjects.id] }),
  studySets: many(studySets),
}));

export const studySetsRelations = relations(studySets, ({ one, many }) => ({
  user: one(users, { fields: [studySets.userId], references: [users.id] }),
  subject: one(subjects, { fields: [studySets.subjectId], references: [subjects.id] }),
  unit: one(units, { fields: [studySets.unitId], references: [units.id] }),
  sourceDocument: one(sourceDocuments, {
    fields: [studySets.sourceDocumentId],
    references: [sourceDocuments.id],
  }),
  terms: many(terms),
  questions: many(questions),
}));

export const termsRelations = relations(terms, ({ one, many }) => ({
  studySet: one(studySets, { fields: [terms.studySetId], references: [studySets.id] }),
  questions: many(questions),
}));

export const questionsRelations = relations(questions, ({ one }) => ({
  studySet: one(studySets, { fields: [questions.studySetId], references: [studySets.id] }),
  term: one(terms, { fields: [questions.termId], references: [terms.id] }),
}));

export const studySessionsRelations = relations(studySessions, ({ one, many }) => ({
  user: one(users, { fields: [studySessions.userId], references: [users.id] }),
  studySet: one(studySets, { fields: [studySessions.studySetId], references: [studySets.id] }),
  responses: many(responses),
}));

export const responsesRelations = relations(responses, ({ one }) => ({
  session: one(studySessions, { fields: [responses.sessionId], references: [studySessions.id] }),
  term: one(terms, { fields: [responses.termId], references: [terms.id] }),
  question: one(questions, { fields: [responses.questionId], references: [questions.id] }),
}));

export const sourceDocumentsRelations = relations(sourceDocuments, ({ one, many }) => ({
  user: one(users, { fields: [sourceDocuments.userId], references: [users.id] }),
  summaries: many(summaries),
  studySets: many(studySets),
}));

export const examDatesRelations = relations(examDates, ({ one }) => ({
  user: one(users, { fields: [examDates.userId], references: [users.id] }),
  subject: one(subjects, { fields: [examDates.subjectId], references: [subjects.id] }),
  unit: one(units, { fields: [examDates.unitId], references: [units.id] }),
}));

export const summariesRelations = relations(summaries, ({ one }) => ({
  user: one(users, { fields: [summaries.userId], references: [users.id] }),
  sourceDocument: one(sourceDocuments, { fields: [summaries.sourceDocumentId], references: [sourceDocuments.id] }),
}));

export const gameScoresRelations = relations(gameScores, ({ one }) => ({
  user: one(users, { fields: [gameScores.userId], references: [users.id] }),
  studySet: one(studySets, { fields: [gameScores.studySetId], references: [studySets.id] }),
}));

export const favoritesRelations = relations(favorites, ({ one }) => ({
  user: one(users, { fields: [favorites.userId], references: [users.id] }),
  studySet: one(studySets, { fields: [favorites.studySetId], references: [studySets.id] }),
}));

export const masteryRecordsRelations = relations(masteryRecords, ({ one }) => ({
  user: one(users, { fields: [masteryRecords.userId], references: [users.id] }),
  term: one(terms, { fields: [masteryRecords.termId], references: [terms.id] }),
}));
