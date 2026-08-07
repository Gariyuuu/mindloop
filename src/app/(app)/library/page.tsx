import { getOrCreateUser } from "@/lib/auth";
import { getLibrarySetsWithStats, getUpcomingExams } from "@/server/queries";
import { LibraryBrowser, type LibrarySet } from "@/components/study/library-browser";

export const metadata = { title: "Library" };

export default async function LibraryPage({
  searchParams,
}: {
  searchParams: Promise<{ filter?: string }>;
}) {
  const { filter } = await searchParams;
  const user = await getOrCreateUser();
  const [sets, exams] = await Promise.all([getLibrarySetsWithStats(user.id), getUpcomingExams(user.id)]);
  const subjectsWithExams = new Set(exams.map((e) => e.subjectId).filter(Boolean));

  const librarySets: LibrarySet[] = sets.map((s) => ({
    id: s.id,
    title: s.title,
    status: s.status,
    isFavorite: s.isFavorite,
    updatedAt: s.updatedAt,
    subjectName: s.subject?.name ?? null,
    termCount: s.terms.length,
    masteryPct: s.masteryPct,
    avgScore: s.avgScore,
    hasUpcomingExam: s.subjectId ? subjectsWithExams.has(s.subjectId) : false,
  }));

  const validFilters = ["recent", "exam_soon", "weakest", "mastered", "favorites"] as const;
  const initialFilter = validFilters.includes(filter as (typeof validFilters)[number]) ? (filter as (typeof validFilters)[number]) : "recent";

  return (
    <div className="mx-auto max-w-6xl space-y-6 p-6">
      <div>
        <h1 className="font-display text-2xl font-semibold">Library</h1>
        <p className="mt-1 text-sm text-muted-foreground">All your study sets, organized and searchable.</p>
      </div>
      <LibraryBrowser sets={librarySets} initialFilter={initialFilter} />
    </div>
  );
}
