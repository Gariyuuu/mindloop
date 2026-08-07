import Link from "next/link";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Layers, Star } from "lucide-react";
import { formatDistanceToNow } from "date-fns";

export function SetCard({
  id,
  title,
  subjectName,
  termCount,
  masteryPct,
  updatedAt,
  isFavorite,
  status,
}: {
  id: string;
  title: string;
  subjectName?: string | null;
  termCount: number;
  masteryPct?: number | null;
  updatedAt: Date;
  isFavorite?: boolean;
  status?: string;
}) {
  return (
    <Link href={`/sets/${id}`}>
      <Card className="card-hover h-full gap-3 rounded-2xl p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <Layers className="size-4" />
          </div>
          {isFavorite && <Star className="size-4 fill-amber-400 text-amber-400" />}
        </div>
        <div>
          <h3 className="line-clamp-2 font-display text-sm font-semibold leading-snug">{title}</h3>
          {subjectName && <p className="mt-0.5 text-xs text-muted-foreground">{subjectName}</p>}
        </div>
        <div className="mt-auto flex items-center justify-between pt-2 text-xs text-muted-foreground">
          <span>{termCount} terms</span>
          {status === "generating" ? (
            <Badge variant="secondary" className="animate-pulse">
              Generating…
            </Badge>
          ) : (
            <span>{formatDistanceToNow(updatedAt, { addSuffix: true })}</span>
          )}
        </div>
        {typeof masteryPct === "number" && (
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
            <div className="h-full rounded-full bg-loop-gradient" style={{ width: `${masteryPct}%` }} />
          </div>
        )}
      </Card>
    </Link>
  );
}
