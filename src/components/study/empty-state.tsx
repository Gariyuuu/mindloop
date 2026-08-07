import Link from "next/link";
import { Button } from "@/components/ui/button";
import { LogoMark } from "@/components/brand/logo-mark";

/** Original CSS/SVG empty-state illustration — a soft "loop" made of two dashed arcs around the logo mark. */
function LoopIllustration() {
  return (
    <div className="relative flex size-20 items-center justify-center">
      <svg viewBox="0 0 80 80" className="absolute inset-0 size-full text-primary/30" fill="none">
        <circle cx="40" cy="40" r="34" stroke="currentColor" strokeWidth="2" strokeDasharray="4 7" />
      </svg>
      <div className="flex size-12 items-center justify-center rounded-2xl bg-primary/10">
        <LogoMark size={26} />
      </div>
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
  icon = "loop",
}: {
  title: string;
  description: string;
  action?: { href: string; label: string };
  icon?: "loop";
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-4 rounded-2xl border border-dashed border-border p-10 text-center">
      {icon === "loop" && <LoopIllustration />}
      <div>
        <p className="font-display font-semibold">{title}</p>
        <p className="mx-auto mt-1 max-w-xs text-sm text-muted-foreground">{description}</p>
      </div>
      {action && (
        <Button asChild size="sm">
          <Link href={action.href}>{action.label}</Link>
        </Button>
      )}
    </div>
  );
}
