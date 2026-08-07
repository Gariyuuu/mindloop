export type RecallTerm = {
  id: string;
  term: string;
  definition: string;
  relatedConcepts: string[];
  sourceExcerpt: string | null;
};

export type RecallPrompt = { termId: string; prompt: string; idealAnswer: string; sourceExcerpt: string | null };

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function buildRecallPrompts(terms: RecallTerm[]): RecallPrompt[] {
  return shuffle(terms).map((t) => {
    if (t.relatedConcepts.length > 0 && Math.random() < 0.4) {
      const related = t.relatedConcepts[Math.floor(Math.random() * t.relatedConcepts.length)];
      return {
        termId: t.id,
        prompt: `How does "${t.term}" differ from "${related}"?`,
        idealAnswer: t.definition,
        sourceExcerpt: t.sourceExcerpt,
      };
    }
    return {
      termId: t.id,
      prompt: `Explain "${t.term}" without looking.`,
      idealAnswer: t.definition,
      sourceExcerpt: t.sourceExcerpt,
    };
  });
}
