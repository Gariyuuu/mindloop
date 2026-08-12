import "server-only";
import { db, safeQuery } from "@/db";
import { subjects, studySets, terms, examDates, studySessions, masteryRecords, responses, units, gameScores } from "@/db/schema";
import { and, asc, desc, eq, gte, inArray, sql } from "drizzle-orm";

export async function getSubjectsWithSets(userId: string) {
  return safeQuery(
    () =>
      db.query.subjects.findMany({
        where: eq(subjects.userId, userId),
        orderBy: [desc(subjects.updatedAt)],
        with: {
          units: { orderBy: [units.position] },
          studySets: { orderBy: [desc(studySets.updatedAt)], with: { terms: { columns: { id: true } } } },
        },
      }),
    [],
  );
}

export async function getLibrarySets(userId: string) {
  return safeQuery(
    () =>
      db.query.studySets.findMany({
        where: eq(studySets.userId, userId),
        orderBy: [desc(studySets.updatedAt)],
        with: { subject: true, terms: { columns: { id: true } } },
      }),
    [],
  );
}

export async function getLibrarySetsWithStats(userId: string) {
  return safeQuery(async () => {
    const sets = await getLibrarySets(userId);
    const setIds = sets.map((s) => s.id);
    if (setIds.length === 0) return [];

    const allTermIds = sets.flatMap((s) => s.terms.map((t) => t.id));
    const mastery = await getTermMastery(userId, allTermIds);
    const masteredByTerm = new Set(mastery.filter((m) => m.level === "mastered").map((m) => m.termId));

    const scoreRows = await db
      .select({ studySetId: studySessions.studySetId, avgScore: sql<number>`avg(${studySessions.score})` })
      .from(studySessions)
      .where(and(eq(studySessions.userId, userId), inArray(studySessions.studySetId, setIds)))
      .groupBy(studySessions.studySetId);
    const scoreBySet = new Map(scoreRows.map((r) => [r.studySetId, Math.round(r.avgScore ?? 0)]));

    return sets.map((s) => {
      const termIds = s.terms.map((t) => t.id);
      const masteredCount = termIds.filter((id) => masteredByTerm.has(id)).length;
      return {
        ...s,
        masteryPct: termIds.length ? Math.round((masteredCount / termIds.length) * 100) : 0,
        avgScore: scoreBySet.get(s.id) ?? null,
      };
    });
  }, []);
}

export async function getStudySetDetail(userId: string, studySetId: string) {
  return safeQuery(
    () =>
      db.query.studySets.findFirst({
        where: and(eq(studySets.id, studySetId), eq(studySets.userId, userId)),
        with: {
          subject: true,
          unit: true,
          sourceDocument: true,
          terms: { orderBy: (t, { asc }) => [asc(t.position)] },
          questions: true,
        },
      }),
    undefined,
  );
}

export async function getTermMastery(userId: string, termIds: string[]) {
  if (termIds.length === 0) return [];
  return safeQuery(
    () =>
      db.query.masteryRecords.findMany({
        where: and(eq(masteryRecords.userId, userId), inArray(masteryRecords.termId, termIds)),
      }),
    [],
  );
}

export async function getUpcomingExams(userId: string) {
  return safeQuery(
    () =>
      db.query.examDates.findMany({
        where: and(eq(examDates.userId, userId), gte(examDates.date, new Date(Date.now() - 1000 * 60 * 60 * 24))),
        orderBy: (e, { asc }) => [asc(e.date)],
        with: { subject: true },
      }),
    [],
  );
}

export async function getRecentSessions(userId: string, limit = 10) {
  return safeQuery(
    () =>
      db.query.studySessions.findMany({
        where: eq(studySessions.userId, userId),
        orderBy: [desc(studySessions.startedAt)],
        limit,
        with: { studySet: true },
      }),
    [],
  );
}

export async function getDashboardStats(userId: string) {
  return safeQuery(
    async () => {
      const [sessionStats] = await db
        .select({
          totalSessions: sql<number>`count(*)::int`,
          totalItems: sql<number>`coalesce(sum(${studySessions.itemsSeen}), 0)::int`,
          totalCorrect: sql<number>`coalesce(sum(${studySessions.itemsCorrect}), 0)::int`,
          totalSeconds: sql<number>`coalesce(sum(${studySessions.durationSeconds}), 0)::int`,
        })
        .from(studySessions)
        .where(eq(studySessions.userId, userId));

      return {
        totalSessions: sessionStats?.totalSessions ?? 0,
        totalItems: sessionStats?.totalItems ?? 0,
        accuracy: sessionStats?.totalItems ? Math.round((sessionStats.totalCorrect / sessionStats.totalItems) * 100) : null,
        totalMinutes: Math.round((sessionStats?.totalSeconds ?? 0) / 60),
      };
    },
    { totalSessions: 0, totalItems: 0, accuracy: null, totalMinutes: 0 },
  );
}

/** Weak topics: aggregate accuracy by topic across all of the user's terms/responses (spec section 19). */
export async function getWeakTopics(userId: string, limit = 5) {
  return safeQuery(async () => {
    const rows = await db
      .select({
        topic: terms.topic,
        total: sql<number>`count(*)::int`,
        correct: sql<number>`sum(case when ${responses.isCorrect} then 1 else 0 end)::int`,
      })
      .from(responses)
      .innerJoin(studySessions, eq(responses.sessionId, studySessions.id))
      .innerJoin(terms, eq(responses.termId, terms.id))
      .where(and(eq(studySessions.userId, userId), sql`${terms.topic} is not null`))
      .groupBy(terms.topic)
      .having(sql`count(*) >= 3`);

    return rows
      .map((r) => ({ topic: r.topic!, accuracy: Math.round((r.correct / r.total) * 100), attempts: r.total }))
      .sort((a, b) => a.accuracy - b.accuracy)
      .slice(0, limit);
  }, []);
}

export async function getBestGameScore(userId: string, studySetId: string, mode: "match" | "blast") {
  return safeQuery(
    async () => {
      const row = await db.query.gameScores.findFirst({
        where: and(eq(gameScores.userId, userId), eq(gameScores.studySetId, studySetId), eq(gameScores.mode, mode)),
        orderBy: mode === "match" ? [asc(gameScores.timeMs)] : [desc(gameScores.score)],
      });
      return row ?? null;
    },
    null,
  );
}

export async function getProgressStats(userId: string) {
  return safeQuery(
    async () => {
      const [row] = await db
        .select({
          totalResponses: sql<number>`count(*)::int`,
          totalCorrect: sql<number>`sum(case when ${responses.isCorrect} then 1 else 0 end)::int`,
          avgResponseMs: sql<number>`coalesce(avg(${responses.responseTimeMs}), 0)::int`,
        })
        .from(responses)
        .innerJoin(studySessions, eq(responses.sessionId, studySessions.id))
        .where(eq(studySessions.userId, userId));

      const [masteredRow] = await db
        .select({ count: sql<number>`count(*)::int` })
        .from(masteryRecords)
        .where(and(eq(masteryRecords.userId, userId), eq(masteryRecords.level, "mastered")));

      return {
        totalResponses: row?.totalResponses ?? 0,
        accuracy: row?.totalResponses ? Math.round(((row.totalCorrect ?? 0) / row.totalResponses) * 100) : null,
        avgResponseMs: row?.avgResponseMs ?? 0,
        totalMastered: masteredRow?.count ?? 0,
      };
    },
    { totalResponses: 0, accuracy: null, avgResponseMs: 0, totalMastered: 0 },
  );
}

/** Mastery + accuracy grouped by topic, split into strongest/weakest for the progress dashboard. */
export async function getTopicBreakdown(userId: string) {
  return safeQuery(
    async () => {
      const rows = await db
        .select({
          topic: terms.topic,
          total: sql<number>`count(*)::int`,
          correct: sql<number>`sum(case when ${responses.isCorrect} then 1 else 0 end)::int`,
        })
        .from(responses)
        .innerJoin(studySessions, eq(responses.sessionId, studySessions.id))
        .innerJoin(terms, eq(responses.termId, terms.id))
        .where(and(eq(studySessions.userId, userId), sql`${terms.topic} is not null`))
        .groupBy(terms.topic)
        .having(sql`count(*) >= 2`);

      const withAccuracy = rows.map((r) => ({ topic: r.topic!, accuracy: Math.round((r.correct / r.total) * 100), attempts: r.total }));
      const sorted = [...withAccuracy].sort((a, b) => b.accuracy - a.accuracy);
      return { strongest: sorted.slice(0, 5), weakest: sorted.slice(-5).reverse() };
    },
    { strongest: [], weakest: [] },
  );
}

export async function getStudyTimeSeries(userId: string, days: number) {
  return safeQuery(async () => {
    const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
    const rows = await db
      .select({
        day: sql<string>`to_char(${studySessions.startedAt}, 'YYYY-MM-DD')`,
        minutes: sql<number>`round(coalesce(sum(${studySessions.durationSeconds}), 0) / 60.0)::int`,
        items: sql<number>`coalesce(sum(${studySessions.itemsSeen}), 0)::int`,
      })
      .from(studySessions)
      .where(and(eq(studySessions.userId, userId), gte(studySessions.startedAt, since)))
      .groupBy(sql`to_char(${studySessions.startedAt}, 'YYYY-MM-DD')`)
      .orderBy(sql`to_char(${studySessions.startedAt}, 'YYYY-MM-DD')`);
    return rows;
  }, []);
}

export async function getFullSessionHistory(userId: string, limit = 50) {
  return safeQuery(
    () =>
      db.query.studySessions.findMany({
        where: eq(studySessions.userId, userId),
        orderBy: [desc(studySessions.startedAt)],
        limit,
        with: { studySet: true },
      }),
    [],
  );
}

export async function getMasteryProgress(userId: string, studySetId: string) {
  return safeQuery(
    async () => {
      const setTerms = await db.query.terms.findMany({ where: eq(terms.studySetId, studySetId) });
      const termIds = setTerms.map((t) => t.id);
      const mastery = await getTermMastery(userId, termIds);
      const masteredCount = mastery.filter((m) => m.level === "mastered").length;
      return { total: setTerms.length, mastered: masteredCount, records: mastery };
    },
    { total: 0, mastered: 0, records: [] },
  );
}
