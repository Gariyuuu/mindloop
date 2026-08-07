import { generateObject, generateText, streamText, type ModelMessage } from "ai";
import { getModel, currentProviderName } from "./models";
import {
  studySetExtractionSchema,
  questionSetSchema,
  summarySchema,
  gradedAnswerSchema,
  type StudySetExtraction,
  type GeneratedQuestion,
  type SummaryResult,
  type GradedAnswer,
} from "./schemas";
import { buildExtractionPrompt, buildQuestionPrompt, buildSummaryPrompt, truncateForBudget, GROUNDING_RULES } from "./prompts";

export interface TutorContext {
  studySetTitle: string;
  terms: { term: string; definition: string; example: string | null; sourceSection: string | null }[];
  sourceExcerpt?: string;
}

/**
 * AIProvider — the single seam every AI-backed feature calls through.
 * Swapping providers (Anthropic/OpenAI/Gemini/self-hosted) is a matter of
 * changing AI_PROVIDER in env; nothing above this layer knows which vendor
 * is in use.
 */
export const AIProvider = {
  name: currentProviderName,

  async summarizeContent(params: { text: string; style: string }): Promise<SummaryResult> {
    const { object } = await generateObject({
      model: getModel("smart"),
      schema: summarySchema,
      prompt: buildSummaryPrompt({ text: truncateForBudget(params.text), style: params.style }),
    });
    return object;
  },

  async extractStudySet(params: {
    text: string;
    depth: string;
    priority: string;
    cardCount: string | number;
    difficulty: string;
  }): Promise<StudySetExtraction> {
    const { object } = await generateObject({
      model: getModel("smart"),
      schema: studySetExtractionSchema,
      prompt: buildExtractionPrompt({ ...params, text: truncateForBudget(params.text) }),
    });
    return object;
  },

  async generateQuestions(params: {
    sourceText: string;
    termsSummary: string;
    count: number;
    types: string[];
    difficulty: string;
    focus?: string;
  }): Promise<GeneratedQuestion[]> {
    const { object } = await generateObject({
      model: getModel("smart"),
      schema: questionSetSchema,
      prompt: buildQuestionPrompt({ ...params, sourceText: truncateForBudget(params.sourceText, 12000) }),
    });
    return object.questions;
  },

  async regenerateExample(params: { term: string; definition: string; sourceText: string }): Promise<string | null> {
    const { object } = await generateObject({
      model: getModel("fast"),
      schema: (await import("./schemas")).generatedTermSchema.pick({ example: true }),
      prompt: `${GROUNDING_RULES}\n\nWrite one new contextual example sentence for this flashcard, grounded in the source material. Term: "${params.term}". Definition: "${params.definition}".\n\nSOURCE:\n"""\n${truncateForBudget(params.sourceText, 8000)}\n"""`,
    });
    return object.example;
  },

  async regenerateDefinition(params: { term: string; sourceText: string }): Promise<string> {
    const { text } = await generateText({
      model: getModel("fast"),
      prompt: `${GROUNDING_RULES}\n\nWrite one concise (1-3 sentence) definition for "${params.term}" based only on this source material. Respond with only the definition text, no preamble.\n\nSOURCE:\n"""\n${truncateForBudget(params.sourceText, 8000)}\n"""`,
    });
    return text.trim();
  },

  async gradeWrittenAnswer(params: {
    question: string;
    idealAnswer: string;
    userAnswer: string;
  }): Promise<GradedAnswer> {
    const { object } = await generateObject({
      model: getModel("fast"),
      schema: gradedAnswerSchema,
      prompt: `Grade this written recall answer using semantic understanding, not exact wording. Never penalize for using synonyms or different phrasing that conveys the same meaning. Write your feedback in the same language as the question.

Question: ${params.question}
Ideal answer: ${params.idealAnswer}
Student's answer: ${params.userAnswer}

Return a verdict and brief feedback, plus any specific important points the student's answer missed.`,
    });
    return object;
  },

  async explainAnswer(params: { question: string; correctAnswer: string; userAnswer: string; sourceExcerpt?: string }): Promise<string> {
    const { text } = await generateText({
      model: getModel("fast"),
      prompt: `A student answered a practice question incorrectly. Explain clearly why the correct answer is right and briefly why their answer was wrong, referencing the source material if given. Keep it under 120 words. Write entirely in the same language as the question — never mix in another language or script.

Question: ${params.question}
Correct answer: ${params.correctAnswer}
Student's answer: ${params.userAnswer}
${params.sourceExcerpt ? `Source: ${params.sourceExcerpt}` : ""}`,
    });
    return text.trim();
  },

  /**
   * Rewrites text to read as naturally human-written — varied sentence
   * rhythm, no AI-cliché filler ("in today's fast-paced world", "it's
   * important to note that", over-hedging, listicle-y transitions) — while
   * preserving meaning and matching the requested tone.
   */
  async humanizeText(params: { text: string; tone: string }): Promise<string> {
    const toneInstructions: Record<string, string> = {
      natural: "Sound like an ordinary person wrote it — plain, direct, unpolished in a good way.",
      casual: "Sound relaxed and conversational, like texting a friend — contractions, informal phrasing, fine.",
      professional: "Sound like a competent colleague wrote it for work — clear and polished, but still human, not corporate-speak.",
      academic: "Sound like a student or researcher wrote it — precise and structured, but with natural variation, not template-y.",
    };
    const { text } = await generateText({
      model: getModel("smart"),
      prompt: `Rewrite the following text so it reads as naturally human-written, not AI-generated.

${toneInstructions[params.tone] ?? toneInstructions.natural}

Rules:
- Preserve the original meaning and every factual claim exactly — don't add, remove, or invent information.
- Vary sentence length and structure the way a real person naturally does; avoid uniform, evenly-paced sentences.
- Cut AI-cliché phrases and structures: "in today's fast-paced world", "it's important to note that", "delve into", "moreover"/"furthermore" as constant connectors, excessive hedging, and generic listicle framing.
- Keep any technical terms, numbers, names, and quotes exactly as given.
- Write entirely in the same language as the input — never mix in another language or script.
- Output ONLY the rewritten text. No preamble, no explanation, no quotation marks wrapping it.

TEXT TO REWRITE:
"""
${params.text}
"""`,
    });
    return text.trim();
  },

  /**
   * Quality control pass (spec section 22): looks for duplicate/vague cards,
   * overly-easy questions, and unsupported answers, and proposes fixes. Runs
   * once per generation, not per view, to keep cost bounded.
   */
  async qualityCheckTerms(terms: { term: string; definition: string; example: string | null }[]) {
    if (terms.length === 0) return { issues: [] as { termOrPrompt: string; problem: string; fix: string }[] };
    const { object } = await generateObject({
      model: getModel("fast"),
      schema: (await import("./schemas")).qualityReportSchema,
      prompt: `Review this generated flashcard set for problems: near-duplicate cards, vague/circular definitions, overly long cards, or cards with no real educational value, or text that mixes in words/characters from a different language than the rest of the card. For each problem found, propose a concrete fix (corrected definition text, in the same language as the original). Only report real issues — most cards will be fine.

CARDS:
${terms.map((t, i) => `${i + 1}. ${t.term}: ${t.definition}${t.example ? ` | example: ${t.example}` : ""}`).join("\n")}`,
    });
    return object;
  },

  /** Streaming AI tutor grounded only in the given study set's material. */
  streamTutorChat(params: { messages: ModelMessage[]; context: TutorContext; allowOutsideKnowledge: boolean }) {
    const contextBlock = params.context.terms
      .map((t) => `- ${t.term}: ${t.definition}${t.example ? ` (e.g. ${t.example})` : ""}${t.sourceSection ? ` [${t.sourceSection}]` : ""}`)
      .join("\n");

    const system = `You are the Mindloop AI Tutor for the study set "${params.context.studySetTitle}".
${
  params.allowOutsideKnowledge
    ? "The student has allowed you to use outside knowledge beyond their material, but always prefer and prioritize their material first."
    : "Stay grounded ONLY in the study set material below unless the student explicitly asks for outside knowledge. If asked something unrelated to this material, say so honestly rather than fabricating a connection."
}
Never fake a citation — only say "Based on: <section>" when the material actually names that section.
Adapt to the tutor mode the student requests (Quiz Me, Explain This, Socratic Tutor, Exam Prep, Rapid Fire, Teach Me, Ask Questions). Keep answers focused and use active-recall techniques: ask the student to answer before revealing more when quizzing.
Always reply in the same language the student is writing in (English unless they switch). Never mix in words or characters from another language or script mid-sentence.

STUDY SET MATERIAL:
${contextBlock || "(no terms yet)"}
${params.context.sourceExcerpt ? `\nSOURCE EXCERPT:\n${params.context.sourceExcerpt}` : ""}`;

    return streamText({
      model: getModel("smart"),
      system,
      messages: params.messages,
    });
  },
};
