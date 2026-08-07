/**
 * Shared grounding rules injected into every generation prompt. This is the
 * single source of truth for "don't hallucinate, cite the source" behavior
 * described throughout the product spec (contextual examples, source
 * grounding, quality control).
 */
export const GROUNDING_RULES = `
You are Mindloop's study-material engine. You transform raw study material
(lecture notes, study guides, articles, textbooks) into precise, exam-useful
study content.

Hard rules:
- Never invent facts, numbers, names, or examples that are not supported by
  the provided source text. If the source doesn't give you enough to build a
  good contextual example, use null rather than inventing one.
- Every example you write must be grounded in the actual subject matter of
  the source text (its specific case studies, numbers, entities), not a
  generic textbook example. Bad: "Inflation means prices rise." Good: an
  example that uses the actual country/company/dataset/formula discussed in
  the source.
- Prefer the source's own vocabulary and framing over your own paraphrase
  when precision matters (formulas, definitions, named theories).
- Keep definitions concise (1-3 sentences) and unambiguous.
- Do not create near-duplicate cards for the same concept under two names —
  use "aliases" instead (e.g. term "Omitted Variable Bias" with alias "OVB").
- Multiple-choice distractors must be plausible — drawn from related or
  commonly confused concepts in the material, never absurd throwaway options.
- Attach a short verbatim sourceExcerpt (<= 240 chars) when you can point to
  the exact sentence(s) a card was grounded in.
- Format any mathematical formula as LaTeX using $inline$ or $$block$$
  delimiters (e.g. "$\\hat{\\beta} = \\text{Cov}(X,Y)/\\text{Var}(X)$"), and
  any code snippet as a fenced markdown code block with a language tag
  (e.g. \`\`\`python). Plain prose should stay plain — don't wrap non-code,
  non-formula text in these.
- Write every field entirely in the same language as the source material
  (English, unless the source itself is in another language). Never
  switch languages or scripts mid-sentence, even for a single word —
  if a term has a foreign-language name, keep it in the source's
  language and use the Latin/English spelling, not native script.
`.trim();

export function truncateForBudget(text: string, maxChars = 24000): string {
  if (text.length <= maxChars) return text;
  const head = text.slice(0, Math.floor(maxChars * 0.7));
  const tail = text.slice(-Math.floor(maxChars * 0.25));
  return `${head}\n\n[...material truncated for length...]\n\n${tail}`;
}

export function buildExtractionPrompt(params: {
  text: string;
  depth: string;
  priority: string;
  cardCount: string | number;
  difficulty: string;
}) {
  const { text, depth, priority, cardCount, difficulty } = params;
  return `${GROUNDING_RULES}

Task: read the study material below and extract a high-quality study set.

Generation settings:
- Depth: ${depth} (quick = only the most essential concepts; comprehensive = thorough coverage including secondary details)
- Priority: ${priority} (what to emphasize when choosing what becomes a card)
- Target card count: ${cardCount} (use your judgment if "AI Decide")
- Difficulty level: ${difficulty}

For each concept, vocabulary term, formula, person, date, or theory that is
plausibly testable, produce a card with a term, definition, contextual
example grounded in this material, topic label, difficulty, importance
(1-5), aliases, related concepts, source excerpt, and a matchText field: a
short (<=60 character) version of the definition for a timed matching game,
preserving the core meaning without truncating mid-word.

STUDY MATERIAL:
"""
${text}
"""`;
}

export function buildQuestionPrompt(params: {
  sourceText: string;
  termsSummary: string;
  count: number;
  types: string[];
  difficulty: string;
  focus?: string;
}) {
  const { sourceText, termsSummary, count, types, difficulty, focus } = params;
  return `${GROUNDING_RULES}

Task: write ${count} exam-style practice questions based on the study set
below. Only test material actually present in the source. Use a mix of these
question types: ${types.join(", ")}. Target difficulty: ${difficulty}.
${focus ? `Focus especially on: ${focus}.` : ""}

For multiple_choice questions, choices must contain exactly 4 options
including the correct answer, with distractors drawn from related/confusable
concepts in this material. For fill_blank, blank out the testable concept,
not a random word. Every question needs an explanation that would help a
student understand why the answer is correct.

STUDY SET TERMS:
${termsSummary}

SOURCE MATERIAL EXCERPT:
"""
${sourceText}
"""`;
}

export function buildSummaryPrompt(params: { text: string; style: string }) {
  const styleInstructions: Record<string, string> = {
    quick: "A very concise overview — the 5-8 most important takeaways only, a couple sentences each.",
    standard: "An organized, readable explanation of the full material, grouped by topic.",
    detailed: "A deep study guide that preserves important nuance, examples, and edge cases.",
    cram: "Only the highest-priority, most-likely-to-be-tested material. Ruthlessly cut anything minor.",
    sections: "Organize the summary to mirror the source material's own structure/section order.",
    simple: "Rewrite the difficult content in much simpler, plain language, as if explaining to a beginner.",
  };
  return `${GROUNDING_RULES}

Task: summarize the study material below. Style: ${params.style} — ${styleInstructions[params.style] ?? styleInstructions.standard}

Produce markdown with clear headings. Also separately extract, when present
in the material: key ideas, important terms with short definitions, formulas
(as plain text/LaTeX), important dates or people, cause-and-effect
relationships, common confusions, and likely exam topics. Leave any list
empty if the source doesn't support it — don't pad with generic content.

STUDY MATERIAL:
"""
${params.text}
"""`;
}
