import type { MasteryLevel } from "@/lib/mastery";

export type LearnTerm = {
  id: string;
  term: string;
  definition: string;
  example: string | null;
  masteryLevel: MasteryLevel;
};

export type LearnItem =
  | { kind: "mc_term"; termId: string; prompt: string; choices: string[]; answer: string }
  | { kind: "mc_def"; termId: string; prompt: string; choices: string[]; answer: string }
  | { kind: "true_false"; termId: string; statement: string; answer: boolean }
  | { kind: "fill_blank"; termId: string; prompt: string; answer: string }
  | { kind: "written"; termId: string; prompt: string; idealAnswer: string };

const WEIGHT: Record<MasteryLevel, number> = { new: 4, learning: 3, familiar: 2, strong: 1, mastered: 0.4 };

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function findBlankable(term: LearnTerm): { prompt: string; answer: string } | null {
  if (!term.example) return null;
  const idx = term.example.toLowerCase().indexOf(term.term.toLowerCase());
  if (idx === -1) return null;
  const before = term.example.slice(0, idx);
  const after = term.example.slice(idx + term.term.length);
  return { prompt: `${before}______${after}`, answer: term.term };
}

export function buildLearnQueue(terms: LearnTerm[], targetLength = 30): LearnItem[] {
  if (terms.length === 0) return [];
  const pool: LearnTerm[] = [];
  for (const t of terms) {
    const copies = Math.max(1, Math.round(WEIGHT[t.masteryLevel]));
    for (let i = 0; i < copies; i++) pool.push(t);
  }
  const queueTerms = shuffle(pool).slice(0, Math.min(targetLength, pool.length));

  return queueTerms.map((term): LearnItem => {
    const others = terms.filter((t) => t.id !== term.id);
    const distractorDefs = shuffle(others).slice(0, 3).map((t) => t.definition);
    const distractorTerms = shuffle(others).slice(0, 3).map((t) => t.term);

    const roll = Math.random();
    if (roll < 0.15) {
      return { kind: "written", termId: term.id, prompt: `Explain: ${term.term}`, idealAnswer: term.definition };
    }
    if (roll < 0.3) {
      const blank = findBlankable(term);
      if (blank) return { kind: "fill_blank", termId: term.id, prompt: blank.prompt, answer: blank.answer };
    }
    if (roll < 0.5 && distractorDefs.length >= 2) {
      const trueStatement = Math.random() < 0.5;
      const statement = trueStatement
        ? `"${term.term}" means: ${term.definition}`
        : `"${term.term}" means: ${distractorDefs[0]}`;
      return { kind: "true_false", termId: term.id, statement, answer: trueStatement };
    }
    if (Math.random() < 0.5 && distractorDefs.length >= 3) {
      return {
        kind: "mc_def",
        termId: term.id,
        prompt: term.term,
        choices: shuffle([term.definition, ...distractorDefs]),
        answer: term.definition,
      };
    }
    if (distractorTerms.length >= 3) {
      return {
        kind: "mc_term",
        termId: term.id,
        prompt: term.definition,
        choices: shuffle([term.term, ...distractorTerms]),
        answer: term.term,
      };
    }
    return { kind: "written", termId: term.id, prompt: `Explain: ${term.term}`, idealAnswer: term.definition };
  });
}
