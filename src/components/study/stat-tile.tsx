import { Card } from "@/components/ui/card";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export function StatTile({
  icon: Icon,
  label,
  value,
  hint,
  accent,
  live = false,
}: {
  icon: LucideIcon;
  label: string;
  value: string;
  hint?: string;
  accent?: "violet" | "amber" | "emerald" | "rose";
  /**
   * Marks a stat that can be LOST rather than only accumulated — in practice,
   * the streak. Across the W5 group exactly one tile in a row carries this, so
   * the distinction still means something when the eye lands on it.
   */
  live?: boolean;
}) {
  const accentClass = {
    violet: "bg-violet-500/10 text-violet-600 dark:text-violet-400",
    amber: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
    emerald: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
    rose: "bg-rose-500/10 text-rose-600 dark:text-rose-400",
  }[accent ?? "violet"];

  return (
    <Card
      className={cn(
        "gap-1 rounded-2xl p-4 transition-[border-color] duration-(--duration) ease-(--ease)",
        live && "border-amber-500/35",
      )}
    >
      <div className={cn("mb-2 flex size-8 items-center justify-center rounded-lg", accentClass)}>
        <Icon className="size-4" />
      </div>
      <p className="font-display text-2xl font-semibold tabular-nums">{value}</p>
      <p className="text-xs text-muted-foreground">{label}</p>
      {/* was text-[11px] — below the 12px floor, and this is the only place the
          personal-best figure appears. */}
      {hint && <p className="text-xs text-muted-foreground/70">{hint}</p>}
    </Card>
  );
}
