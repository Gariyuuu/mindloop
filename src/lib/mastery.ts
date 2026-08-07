export const MASTERY_LEVELS = ["new", "learning", "familiar", "strong", "mastered"] as const;
export type MasteryLevel = (typeof MASTERY_LEVELS)[number];

// Streak of consecutive correct reviews needed to REACH each level. A single
// correct answer can only ever reach "learning" — mastery requires several
// consecutive correct reviews, never a lucky guess.
export const STREAK_FOR_LEVEL: Record<MasteryLevel, number> = {
  new: 0,
  learning: 1,
  familiar: 3,
  strong: 5,
  mastered: 8,
};

export function levelForStreak(streak: number): MasteryLevel {
  let level: MasteryLevel = "new";
  for (const l of MASTERY_LEVELS) {
    if (streak >= STREAK_FOR_LEVEL[l]) level = l;
  }
  return level;
}

export function nextStreak(prevStreak: number, isCorrect: boolean): number {
  return isCorrect ? prevStreak + 1 : Math.max(0, prevStreak - 2);
}

export const MASTERY_LABEL: Record<MasteryLevel, string> = {
  new: "New",
  learning: "Learning",
  familiar: "Familiar",
  strong: "Strong",
  mastered: "Mastered",
};
