import Link from "next/link";
import { notFound } from "next/navigation";
import { getOrCreateUser } from "@/lib/auth";
import { getStudySetDetail } from "@/server/queries";
import { TermEditorList } from "@/components/study/term-editor-list";
import { RetryGenerationBanner } from "@/components/study/retry-generation-button";
import { Card } from "@/components/ui/card";
import { Layers, Brain, ListChecks, Grid3x3, Zap, MessageSquareText, PencilLine } from "lucide-react";

export default async function StudySetOverviewPage({ params }: { params: Promise<{ setId: string }> }) {
  const { setId } = await params;
  const user = await getOrCreateUser();
  const set = await getStudySetDetail(user.id, setId);
  if (!set) notFound();

  const modes = [
    { href: `/sets/${setId}/flashcards`, label: "Flashcards", icon: Layers, desc: "Flip through terms and self-rate." },
    { href: `/sets/${setId}/learn`, label: "Learn", icon: Brain, desc: "Adaptive mixed-question review." },
    { href: `/sets/${setId}/test`, label: "Test", icon: ListChecks, desc: "Generate a custom practice exam." },
    { href: `/sets/${setId}/match`, label: "Match", icon: Grid3x3, desc: "Race to pair terms with definitions." },
    { href: `/sets/${setId}/blast`, label: "Blast", icon: Zap, desc: "Fast-paced rapid recall." },
    { href: `/sets/${setId}/tutor`, label: "Ask AI", icon: MessageSquareText, desc: "Chat with a tutor grounded in this set." },
  ];

  return (
    <div className="mx-auto max-w-4xl space-y-8 p-6">
      {set.status === "failed" && <RetryGenerationBanner studySetId={setId} lastError={set.lastError} />}

      <section className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {modes.map((m) => (
          <Link key={m.href} href={m.href}>
            <Card className="card-hover h-full gap-2 rounded-2xl p-4">
              <m.icon className="size-5 text-primary" />
              <p className="text-sm font-medium">{m.label}</p>
              <p className="text-xs text-muted-foreground">{m.desc}</p>
            </Card>
          </Link>
        ))}
      </section>

      <section className="space-y-3">
        <div className="flex items-center gap-2">
          <PencilLine className="size-4 text-muted-foreground" />
          <h2 className="font-display text-lg font-semibold">Edit cards</h2>
        </div>
        <TermEditorList studySetId={setId} initialTerms={set.terms} />
      </section>
    </div>
  );
}
