import Link from "next/link";
import { getOrCreateUser } from "@/lib/auth";
import {
  getDashboardStats,
  getProgressStats,
  getTopicBreakdown,
  getStudyTimeSeries,
  getFullSessionHistory,
} from "@/server/queries";
import { StatTile } from "@/components/study/stat-tile";
import { ProgressChart } from "@/components/study/progress-chart";
import { Card } from "@/components/ui/card";
import { Flame, Target, BookMarked, Clock, Timer, Trophy } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { cn } from "@/lib/utils";

export const metadata = { title: "Progress" };

const RANGES = [
  { id: "7", label: "7 days", days: 7 },
  { id: "30", label: "30 days", days: 30 },
  { id: "120", label: "Semester", days: 120 },
  { id: "3650", label: "All Time", days: 3650 },
];

export default async function ProgressPage({
  searchParams,
}: {
  searchParams: Promise<{ range?: string }>;
}) {
  const { range } = await searchParams;
  const user = await getOrCreateUser();
  const activeRange = RANGES.find((r) => r.id === range) ?? RANGES[1];

  const [dashboard, progress, topics, series, history] = await Promise.all([
    getDashboardStats(user.id),
    getProgressStats(user.id),
    getTopicBreakdown(user.id),
    getStudyTimeSeries(user.id, activeRange.days),
    getFullSessionHistory(user.id, 30),
  ]);

  return (
    <div className="mx-auto max-w-5xl space-y-8 p-6">
      <div>
        <h1 className="font-display text-2xl font-semibold">Progress</h1>
        <p className="mt-1 text-sm text-muted-foreground">Your studying, measured.</p>
      </div>

      <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <StatTile icon={Clock} label="Total time" value={`${dashboard.totalMinutes}m`} accent="violet" />
        <StatTile icon={BookMarked} label="Questions answered" value={String(progress.totalResponses)} accent="amber" />
        <StatTile icon={Target} label="Accuracy" value={progress.accuracy !== null ? `${progress.accuracy}%` : "—"} accent="emerald" />
        <StatTile icon={Trophy} label="Cards mastered" value={String(progress.totalMastered)} accent="rose" />
        <StatTile icon={Flame} label="Current streak" value={`${user.currentStreak}d`} accent="amber" live={user.currentStreak > 0} />
        <StatTile icon={Timer} label="Avg. response" value={`${(progress.avgResponseMs / 1000).toFixed(1)}s`} accent="violet" />
      </section>

      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-lg font-semibold">Study time</h2>
          <div className="flex gap-1">
            {RANGES.map((r) => (
              <Link
                key={r.id}
                href={`/progress?range=${r.id}`}
                className={cn(
                  "rounded-full border px-3 py-1 text-xs font-medium",
                  activeRange.id === r.id ? "border-primary bg-primary text-primary-foreground" : "border-border text-muted-foreground hover:bg-accent"
                )}
              >
                {r.label}
              </Link>
            ))}
          </div>
        </div>
        <Card className="rounded-2xl p-4">
          <ProgressChart data={series} />
        </Card>
      </section>

      <section className="grid grid-cols-1 gap-6 sm:grid-cols-2">
        <div>
          <h2 className="mb-2 font-display text-lg font-semibold">Strongest topics</h2>
          <div className="space-y-1.5">
            {topics.strongest.length === 0 && <p className="text-sm text-muted-foreground">Keep studying to see this.</p>}
            {topics.strongest.map((t) => (
              <div key={t.topic} className="flex items-center justify-between rounded-xl border border-border px-3 py-2 text-sm">
                <span>{t.topic}</span>
                <span className="font-medium text-emerald-600">{t.accuracy}%</span>
              </div>
            ))}
          </div>
        </div>
        <div>
          <h2 className="mb-2 font-display text-lg font-semibold">Weakest topics</h2>
          <div className="space-y-1.5">
            {topics.weakest.length === 0 && <p className="text-sm text-muted-foreground">Keep studying to see this.</p>}
            {topics.weakest.map((t) => (
              <div key={t.topic} className="flex items-center justify-between rounded-xl border border-border px-3 py-2 text-sm">
                <span>{t.topic}</span>
                <span className="font-medium text-rose-600">{t.accuracy}%</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="font-display text-lg font-semibold">Study history</h2>
        {history.length === 0 ? (
          <Card className="rounded-2xl p-4 text-sm text-muted-foreground">No sessions yet.</Card>
        ) : (
          <div className="divide-y divide-border overflow-hidden rounded-2xl border border-border">
            {history.map((s) => (
              <div key={s.id} className="flex items-center justify-between gap-3 bg-card p-3 text-sm">
                <div>
                  <p className="font-medium">{s.studySet?.title ?? "Deleted set"}</p>
                  <p className="text-xs capitalize text-muted-foreground">
                    {s.mode.replace("_", " ")} · {formatDistanceToNow(s.startedAt, { addSuffix: true })} · {Math.round(s.durationSeconds / 60)}m
                  </p>
                </div>
                <div className="text-right text-xs text-muted-foreground">
                  <p>{s.itemsSeen} items</p>
                  {s.score !== null && <p>{Math.round(s.score)}% accuracy</p>}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
