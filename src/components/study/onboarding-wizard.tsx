"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card } from "@/components/ui/card";
import { LogoMark } from "@/components/brand/logo-mark";
import { ArrowRight, Loader2, Sparkles } from "lucide-react";
import { ThinkingOrb } from "thinking-orbs";
import { createSubject } from "@/server/subjects";
import { generateStudySetFromText } from "@/server/study-sets";
import { createPastedDocument } from "@/server/documents";
import { wordCount } from "@/lib/parsing";

export function OnboardingWizard() {
  const [step, setStep] = useState<1 | 2>(1);
  const [subjectName, setSubjectName] = useState("");
  const [subjectId, setSubjectId] = useState<string | null>(null);
  const [text, setText] = useState("");
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  function handleCreateSubject() {
    if (!subjectName.trim()) {
      setStep(2);
      return;
    }
    startTransition(async () => {
      const subject = await createSubject({ name: subjectName.trim() });
      setSubjectId(subject?.id ?? null);
      setStep(2);
    });
  }

  function handleGenerate() {
    if (wordCount(text) < 20) {
      toast.error("Paste at least a few sentences of study material.");
      return;
    }
    startTransition(async () => {
      try {
        const doc = await createPastedDocument({ text, title: subjectName || "My notes" });
        const setId = await generateStudySetFromText({
          text,
          title: subjectName ? `${subjectName} — first set` : undefined,
          subjectId: subjectId ?? undefined,
          sourceDocumentId: doc.id,
        });
        router.push(`/sets/${setId}`);
      } catch {
        toast.error("Generation failed. You can try again from the Library.");
      }
    });
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-loop-gradient p-6">
      <Card className="w-full max-w-lg space-y-6 rounded-3xl p-8">
        <div className="flex justify-center">
          <div className="flex size-12 items-center justify-center rounded-2xl bg-primary/10">
            <LogoMark size={26} />
          </div>
        </div>

        {step === 1 ? (
          <div className="space-y-4 text-center">
            <div>
              <h1 className="font-display text-xl font-semibold">Welcome to Mindloop</h1>
              <p className="mt-1 text-sm text-muted-foreground">What are you studying?</p>
            </div>
            <Input
              value={subjectName}
              onChange={(e) => setSubjectName(e.target.value)}
              placeholder="e.g. ECON 140, Organic Chemistry, AP Bio…"
              className="text-center"
              onKeyDown={(e) => e.key === "Enter" && handleCreateSubject()}
            />
            <Button onClick={handleCreateSubject} disabled={pending} className="w-full gap-2">
              {pending ? <Loader2 className="size-4 animate-spin" /> : <ArrowRight className="size-4" />}
              Continue
            </Button>
            <button onClick={() => setStep(2)} className="text-xs text-muted-foreground underline-offset-4 hover:underline">
              Skip for now
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="text-center">
              <h1 className="font-display text-xl font-semibold">Paste your first study material</h1>
              <p className="mt-1 text-sm text-muted-foreground">Notes, a study guide, or an AI-generated summary — Mindloop builds your first set from it.</p>
            </div>
            <Textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Paste here…"
              className="min-h-48"
            />
            <Button onClick={handleGenerate} disabled={pending} className="w-full gap-2">
              {pending ? <ThinkingOrb state="working" size={20} aria-label="Generating your first set" /> : <Sparkles className="size-4" />}
              {pending ? "Generating your first set…" : "Generate Study Set"}
            </Button>
            <button onClick={() => router.push("/home")} className="mx-auto block text-xs text-muted-foreground underline-offset-4 hover:underline">
              Skip — take me to the dashboard
            </button>
          </div>
        )}
      </Card>
    </div>
  );
}
