import { z } from "zod";

export const difficultyEnum = z.enum(["easy", "medium", "hard"]);
export const questionTypeEnum = z.enum([
  "multiple_choice",
  "true_false",
  "written",
  "fill_blank",
  "short_answer",
]);

export const generatedTermSchema = z.object({
  term: z.string().describe("The concept, vocabulary word, formula name, person, or date."),
  definition: z.string().describe("Concise, precise definition in the student's own study context."),
  example: z
    .string()
    .nullable()
    .describe(
      "A realistic example sentence grounded in the source material's own subject matter. Null only if no sensible example applies."
    ),
  matchText: z
    .string()
    .describe(
      "A short (<=60 character) version of the definition that preserves its core meaning, for use in a timed matching game where long definitions don't fit."
    ),
  aliases: z.array(z.string()).default([]).describe("Abbreviations or alternate names for this same concept (e.g. OVB)."),
  relatedConcepts: z.array(z.string()).default([]).describe("Names of other closely related concepts."),
  topic: z.string().describe("Short topic/category label, e.g. 'Regression', 'World War I'."),
  difficulty: difficultyEnum,
  importance: z.number().int().min(1).max(5).describe("1 = minor detail, 5 = core exam-critical concept."),
  sourceExcerpt: z
    .string()
    .nullable()
    .describe("The short verbatim snippet from the source text this card was grounded in."),
});
export type GeneratedTerm = z.infer<typeof generatedTermSchema>;

export const studySetExtractionSchema = z.object({
  suggestedTitle: z.string().describe("A short descriptive title for this study set."),
  terms: z.array(generatedTermSchema),
});
export type StudySetExtraction = z.infer<typeof studySetExtractionSchema>;

export const generatedQuestionSchema = z.object({
  type: questionTypeEnum,
  prompt: z.string(),
  choices: z
    .array(z.string())
    .nullable()
    .describe("4 choices for multiple_choice (plausible distractors from related concepts), null otherwise."),
  answer: z.string().describe("The correct answer, exactly matching one of `choices` if multiple_choice."),
  explanation: z.string().describe("Why this answer is correct, referencing the source material."),
  difficulty: difficultyEnum,
  topic: z.string(),
  relatedTerm: z.string().nullable().describe("The `term` string from the study set this question tests, if any."),
  sourceExcerpt: z.string().nullable(),
});
export type GeneratedQuestion = z.infer<typeof generatedQuestionSchema>;

export const questionSetSchema = z.object({
  questions: z.array(generatedQuestionSchema),
});

export const summarySchema = z.object({
  title: z.string(),
  markdown: z.string().describe("The full summary, formatted in markdown with headings."),
  keyIdeas: z.array(z.string()).default([]),
  importantTerms: z.array(z.object({ term: z.string(), definition: z.string() })).default([]),
  formulas: z.array(z.string()).default([]),
  importantDatesOrPeople: z.array(z.string()).default([]),
  causeAndEffect: z.array(z.string()).default([]),
  commonConfusions: z.array(z.string()).default([]),
  likelyExamTopics: z.array(z.string()).default([]),
});
export type SummaryResult = z.infer<typeof summarySchema>;

export const gradedAnswerSchema = z.object({
  verdict: z.enum(["correct", "mostly_correct", "partially_correct", "incorrect"]),
  feedback: z.string().describe("1-3 sentences explaining the grade, never penalizing synonyms."),
  missingPoints: z.array(z.string()).default([]),
});
export type GradedAnswer = z.infer<typeof gradedAnswerSchema>;

export const qualityReportSchema = z.object({
  issues: z.array(
    z.object({
      termOrPrompt: z.string(),
      problem: z.string(),
      fix: z.string().describe("The corrected text to replace it with."),
    })
  ),
});
