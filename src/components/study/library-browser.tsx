"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { SetCard } from "@/components/study/set-card";
import { EmptyState } from "@/components/study/empty-state";
import { Search, Plus } from "lucide-react";
import { cn } from "@/lib/utils";

export type LibrarySet = {
  id: string;
  title: string;
  status: string;
  isFavorite: boolean;
  updatedAt: Date;
  subjectName: string | null;
  termCount: number;
  masteryPct: number;
  avgScore: number | null;
  hasUpcomingExam: boolean;
};

type Filter = "recent" | "exam_soon" | "weakest" | "mastered" | "favorites";

const FILTERS: { id: Filter; label: string }[] = [
  { id: "recent", label: "Recent" },
  { id: "exam_soon", label: "Exam Soon" },
  { id: "weakest", label: "Weakest" },
  { id: "mastered", label: "Mastered" },
  { id: "favorites", label: "Favorites" },
];

export function LibraryBrowser({ sets, initialFilter = "recent" }: { sets: LibrarySet[]; initialFilter?: Filter }) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>(initialFilter);

  const filtered = useMemo(() => {
    let result = sets.filter((s) => s.title.toLowerCase().includes(query.toLowerCase()));
    switch (filter) {
      case "exam_soon":
        result = result.filter((s) => s.hasUpcomingExam);
        break;
      case "weakest":
        result = result.filter((s) => s.avgScore !== null).sort((a, b) => (a.avgScore ?? 100) - (b.avgScore ?? 100));
        break;
      case "mastered":
        result = [...result].sort((a, b) => b.masteryPct - a.masteryPct);
        break;
      case "favorites":
        result = result.filter((s) => s.isFavorite);
        break;
      default:
        result = [...result].sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime());
    }
    return result;
  }, [sets, query, filter]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative max-w-sm flex-1">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search your library…" className="pl-9" />
        </div>
        <Button asChild size="sm" className="gap-1.5">
          <Link href="/new"><Plus className="size-3.5" /> Create Study Set</Link>
        </Button>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {FILTERS.map((f) => (
          <button
            key={f.id}
            onClick={() => setFilter(f.id)}
            className={cn(
              "rounded-full border px-3 py-1 text-xs font-medium transition-colors",
              filter === f.id ? "border-primary bg-primary text-primary-foreground" : "border-border text-muted-foreground hover:bg-accent"
            )}
          >
            {f.label}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon="loop"
          title="No sets found"
          description="Try a different filter or search, or create a new study set."
          action={{ href: "/new", label: "Create Study Set" }}
        />
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((s) => (
            <SetCard
              key={s.id}
              id={s.id}
              title={s.title}
              subjectName={s.subjectName}
              termCount={s.termCount}
              masteryPct={s.masteryPct}
              updatedAt={s.updatedAt}
              isFavorite={s.isFavorite}
              status={s.status}
            />
          ))}
        </div>
      )}
    </div>
  );
}
