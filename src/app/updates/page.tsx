import Link from "next/link";
import { CHANGELOG } from "@/lib/changelog";
import { LogoWordmark } from "@/components/brand/logo-mark";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export const metadata = { title: "Patch Notes" };

const SECTIONS: { key: keyof (typeof CHANGELOG)[number]; label: string; color: string }[] = [
  { key: "new", label: "New", color: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400" },
  { key: "improved", label: "Improved", color: "bg-violet-500/10 text-violet-600 dark:text-violet-400" },
  { key: "fixed", label: "Fixed", color: "bg-amber-500/10 text-amber-600 dark:text-amber-400" },
  { key: "uiux", label: "UI/UX", color: "bg-sky-500/10 text-sky-600 dark:text-sky-400" },
  { key: "technical", label: "Technical", color: "bg-rose-500/10 text-rose-600 dark:text-rose-400" },
];

export default function UpdatesPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-10 p-6 py-12">
      <div className="flex items-center justify-between">
        <Link href="/"><LogoWordmark /></Link>
        <Button asChild variant="outline" size="sm">
          <Link href="/home">Back to app</Link>
        </Button>
      </div>

      <div>
        <h1 className="font-display text-3xl font-bold">Patch Notes</h1>
        <p className="mt-1 text-sm text-muted-foreground">Everything shipped in Mindloop, version by version.</p>
      </div>

      <div className="space-y-10">
        {CHANGELOG.map((entry) => (
          <section key={entry.version} className="space-y-4">
            <div className="flex items-center gap-3">
              <h2 className="font-display text-xl font-semibold">{entry.version}</h2>
              <span className="text-sm text-muted-foreground">{entry.date}</span>
            </div>
            <div className="space-y-4">
              {SECTIONS.map(({ key, label, color }) => {
                const items = entry[key] as string[] | undefined;
                if (!items || items.length === 0) return null;
                return (
                  <div key={key}>
                    <Badge className={`mb-2 ${color}`} variant="secondary">{label}</Badge>
                    <ul className="ml-1 list-inside list-disc space-y-1 text-sm text-muted-foreground">
                      {items.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  </div>
                );
              })}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
