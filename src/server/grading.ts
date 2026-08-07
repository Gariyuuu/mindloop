"use server";

import { AIProvider } from "@/lib/ai/provider";

export async function gradeWrittenRecall(input: { prompt: string; idealAnswer: string; userAnswer: string }) {
  return AIProvider.gradeWrittenAnswer({
    question: input.prompt,
    idealAnswer: input.idealAnswer,
    userAnswer: input.userAnswer,
  });
}

export async function explainMissedAnswer(input: { question: string; correctAnswer: string; userAnswer: string; sourceExcerpt?: string }) {
  return AIProvider.explainAnswer(input);
}
