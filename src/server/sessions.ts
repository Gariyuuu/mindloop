"use server";

import { db } from "@/db";
import { studySessions, responses, masteryRecords, users, gameScores } from "@/db/schema";
import { getOrCreateUser } from "@/lib/auth";
import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { levelForStreak, nextStreak } from "@/lib/mastery";

export async function startSession(input: { studySetId?: string; mode: string }) {
  const user = await getOrCreateUser();
  const [session] = await db
    .insert(studySessions)
    .values({ userId: user.id, studySetId: input.studySetId, mode: input.mode })
    .returning();
  return session;
}

export async function recordResponse(input: {
  sessionId: string;
  termId?: string;
  questionId?: string;
  isCorrect: boolean;
  userAnswer?: string;
  responseTimeMs?: number;
  confidence?: "know" | "unsure" | "dont_know";
}) {
  const user = await getOrCreateUser();
  await db.insert(responses).values({
    sessionId: input.sessionId,
    termId: input.termId,
    questionId: input.questionId,
    isCorrect: input.isCorrect,
    userAnswer: input.userAnswer,
    responseTimeMs: input.responseTimeMs,
    confidence: input.confidence,
  });

  if (input.termId) {
    await updateMastery(user.id, input.termId, input.isCorrect);
  }
}

async function updateMastery(userId: string, termId: string, isCorrect: boolean) {
  const existing = await db.query.masteryRecords.findFirst({
    where: and(eq(masteryRecords.userId, userId), eq(masteryRecords.termId, termId)),
  });

  const prevStreak = existing?.correctStreak ?? 0;
  const streak = nextStreak(prevStreak, isCorrect);
  const nextLevel = levelForStreak(streak);

  if (existing) {
    await db
      .update(masteryRecords)
      .set({
        correctStreak: streak,
        level: nextLevel,
        totalCorrect: existing.totalCorrect + (isCorrect ? 1 : 0),
        totalAttempts: existing.totalAttempts + 1,
        lastReviewedAt: new Date(),
      })
      .where(eq(masteryRecords.id, existing.id));
  } else {
    await db.insert(masteryRecords).values({
      userId,
      termId,
      correctStreak: streak,
      level: nextLevel,
      totalCorrect: isCorrect ? 1 : 0,
      totalAttempts: 1,
      lastReviewedAt: new Date(),
    });
  }
}

export async function endSession(sessionId: string, summary?: { score?: number; meta?: Record<string, unknown> }) {
  const user = await getOrCreateUser();
  const sessionResponses = await db.query.responses.findMany({ where: eq(responses.sessionId, sessionId) });
  const itemsSeen = sessionResponses.length;
  const itemsCorrect = sessionResponses.filter((r) => r.isCorrect).length;

  const session = await db.query.studySessions.findFirst({ where: eq(studySessions.id, sessionId) });
  const durationSeconds = session ? Math.max(1, Math.round((Date.now() - session.startedAt.getTime()) / 1000)) : 0;

  await db
    .update(studySessions)
    .set({
      endedAt: new Date(),
      durationSeconds,
      itemsSeen,
      itemsCorrect,
      score: summary?.score ?? (itemsSeen ? Math.round((itemsCorrect / itemsSeen) * 100) : null),
      meta: summary?.meta,
    })
    .where(eq(studySessions.id, sessionId));

  await bumpStreak(user.id);
  revalidatePath("/progress");
  revalidatePath("/home");
}

async function bumpStreak(userId: string) {
  const user = await db.query.users.findFirst({ where: eq(users.id, userId) });
  if (!user) return;
  const now = new Date();
  const last = user.lastStudiedAt;
  const isSameDay = last && last.toDateString() === now.toDateString();
  if (isSameDay) return;

  const isYesterday = last && now.getTime() - last.getTime() < 1000 * 60 * 60 * 48 && now.getTime() - last.getTime() > 0;
  const nextStreak = isYesterday ? user.currentStreak + 1 : 1;

  await db
    .update(users)
    .set({
      currentStreak: nextStreak,
      longestStreak: Math.max(nextStreak, user.longestStreak),
      lastStudiedAt: now,
    })
    .where(eq(users.id, userId));
}

export async function recordGameScore(input: { studySetId: string; mode: "match" | "blast"; variant: string; score: number; timeMs?: number }) {
  const user = await getOrCreateUser();
  const [row] = await db
    .insert(gameScores)
    .values({ userId: user.id, studySetId: input.studySetId, mode: input.mode, variant: input.variant, score: input.score, timeMs: input.timeMs })
    .returning();
  revalidatePath(`/sets/${input.studySetId}/${input.mode}`);
  return row;
}
