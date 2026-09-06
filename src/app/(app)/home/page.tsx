import Link from "next/link";
import { getOrCreateUser } from "@/lib/auth";
import { getSubjectsWithSets, getDashboardStats, getWeakTopics, getUpcomingExams, getRecentSessions } from "@/server/queries";
import { SetCard } from "@/components/study/set-card";
import { StatTile } from "@/components/study/stat-tile";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/study/empty-state";
import { ClipboardPaste, FileUp, Sparkles, Flame, Target, BookMarked, Clock } from "lucide-react";
import { differenceInCalendarDays, formatDistanceToNow } from "date-fns";

export const metadata = { title: "Home" };

export default async function HomePage() {
  const user = await getOrCreateUser();
  const [subjects, stats, weakTopics, exams, sessions] = await Promise.all([
    getSubjectsWithSets(user.id),
    getDashboardStats(user.id),
    getWeakTopics(user.id),
    getUpcomingExams(user.id),
    getRecentSessions(user.id, 6),
  ]);

  const allSets = subjects.flatMap((s) => s.studySets.map((set) => ({ ...set, subjectName: s.name })));
  const recentSets = allSets.slice(0, 4);
  const firstName = user.name?.split(" ")[0];

  return (
    <div className="mx-auto max-w-6xl space-y-8 p-6">
      <section>
        <h1 className="font-display text-2xl font-semibold">
          {firstName ? `What are you studying, ${firstName}?` : "What are you studying?"}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">Paste your notes, upload a document, or pick up where you left off.</p>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <Link href="/new?tab=paste">
            <Card className="card-hover h-full gap-2 rounded-2xl p-4">
              <ClipboardPaste className="size-5 text-primary" />
              <p className="font-medium">Paste Notes</p>
              <p className="text-xs text-muted-foreground">Drop in a study guide or lecture notes.</p>
            </Card>
          </Link>
          <Link href="/new?tab=upload">
            <Card className="card-hover h-full gap-2 rounded-2xl p-4">
              <FileUp className="size-5 text-primary" />
              <p className="font-medium">Upload Document</p>
              <p className="text-xs text-muted-foreground">PDF, DOCX, TXT, or Markdown.</p>
            </Card>
          </Link>
          <Link href="/new?tab=paste&mode=summary">
            <Card className="card-hover h-full gap-2 rounded-2xl p-4">
              <Sparkles className="size-5 text-primary" />
              <p className="font-medium">Generate Summary</p>
              <p className="text-xs text-muted-foreground">Summarize one document before studying.</p>
            </Card>
          </Link>
        </div>
      </section>

      <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatTile icon={Flame} label="Study streak" value={`${user.currentStreak}d`} accent="amber" hint={`Best: ${user.longestStreak}d`} live={user.currentStreak > 0} />
        <StatTile icon={BookMarked} label="Items reviewed" value={String(stats.totalItems)} accent="violet" />
        <StatTile icon={Target} label="Accuracy" value={stats.accuracy !== null ? `${stats.accuracy}%` : "—"} accent="emerald" />
        <StatTile icon={Clock} label="Time studied" value={`${stats.totalMinutes}m`} accent="rose" />
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <section className="space-y-3 lg:col-span-2">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold">Recent Sets</h2>
            <Button asChild variant="ghost" size="sm">
              <Link href="/library">View library</Link>
            </Button>
          </div>
          {recentSets.length === 0 ? (
            <EmptyState
              icon="loop"
              title="No study sets yet"
              description="Create your first set from pasted notes or an uploaded document."
              action={{ href: "/new", label: "Create Study Set" }}
            />
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {recentSets.map((set) => (
                <SetCard
                  key={set.id}
                  id={set.id}
                  title={set.title}
                  subjectName={set.subjectName}
                  termCount={set.terms.length}
                  updatedAt={set.updatedAt}
                  isFavorite={set.isFavorite}
                  status={set.status}
                />
              ))}
            </div>
          )}
        </section>

        <section className="space-y-4">
          <div>
            <h2 className="mb-2 font-display text-lg font-semibold">Upcoming Exams</h2>
            {exams.length === 0 ? (
              <Card className="rounded-2xl p-4 text-sm text-muted-foreground">No exam dates set yet.</Card>
            ) : (
              <div className="space-y-2">
                {exams.slice(0, 3).map((exam) => {
                  const days = differenceInCalendarDays(exam.date, new Date());
                  return (
                    <Card key={exam.id} className="flex-row items-center justify-between rounded-2xl p-3">
                      <div>
                        <p className="text-sm font-medium">{exam.name}</p>
                        <p className="text-xs text-muted-foreground">{exam.subject?.name}</p>
                      </div>
                      <Badge variant="secondary">{days <= 0 ? "Today" : `${days}d`}</Badge>
                    </Card>
                  );
                })}
              </div>
            )}
          </div>

          <div>
            <h2 className="mb-2 font-display text-lg font-semibold">Weakest Topics</h2>
            {weakTopics.length === 0 ? (
              <Card className="rounded-2xl p-4 text-sm text-muted-foreground">
                Study a set and answer some questions to see your weak topics here.
              </Card>
            ) : (
              <div className="space-y-2">
                {weakTopics.map((t) => (
                  <Card key={t.topic} className="flex-row items-center justify-between rounded-2xl p-3">
                    <span className="text-sm">{t.topic}</span>
                    <span className="text-sm font-semibold text-rose-500">{t.accuracy}%</span>
                  </Card>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>

      <section className="space-y-3">
        <h2 className="font-display text-lg font-semibold">Recent Activity</h2>
        {sessions.length === 0 ? (
          <Card className="rounded-2xl p-4 text-sm text-muted-foreground">Your study sessions will show up here.</Card>
        ) : (
          <div className="divide-y divide-border overflow-hidden rounded-2xl border border-border">
            {sessions.map((s) => (
              <div key={s.id} className="flex items-center justify-between gap-3 bg-card p-3 text-sm">
                <div>
                  <p className="font-medium">{s.studySet?.title ?? "Deleted set"}</p>
                  <p className="text-xs capitalize text-muted-foreground">
                    {s.mode} · {formatDistanceToNow(s.startedAt, { addSuffix: true })}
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
