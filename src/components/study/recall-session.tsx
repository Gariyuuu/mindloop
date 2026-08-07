"use client";

import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Progress } from "@/components/ui/progress";
import { Loader2, Eye, ArrowRight, PartyPopper, Quote } from "lucide-react";
import { buildRecallPrompts, type RecallPrompt, type RecallTerm } from "@/lib/study/recall-generator";
import { startSession, recordResponse, endSession } from "@/server/sessions";
import { gradeWrittenRecall } from "@/server/grading";
import { FormattedText } from "./formatted-text";

export function RecallSession({ studySetId, terms }: { studySetId: string; terms: RecallTerm[] }) {
  const [prompts, setPrompts] = useState<RecallPrompt[] | null>(null);
  const [index, setIndex] = useState(0);
  const [answer, setAnswer] = useState("");
  const [revealed, setRevealed] = useState(false);
  const [grading, setGrading] = useState(false);
  const [grade, setGrade] = useState<{ verdict: string; feedback: string; missingPoints: string[] } | null>(null);
  const sessionIdRef = useRef<string | null>(null);

  useEffect(() => {
    // Randomized client-only: see learn-session.tsx for why this can't run during render.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPrompts(buildRecallPrompts(terms));
    startSession({ studySetId, mode: "recall" }).then((s) => (sessionIdRef.current = s.id));
    return () => {
      if (sessionIdRef.current) endSession(sessionIdRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleReveal() {
    const p = prompts?.[index];
    if (!p) return;
    setGrading(true);
    try {
      const g = await gradeWrittenRecall({ prompt: p.prompt, idealAnswer: p.idealAnswer, userAnswer: answer });
      setGrade(g);
      const isCorrect = g.verdict === "correct" || g.verdict === "mostly_correct";
      if (sessionIdRef.current) {
        recordResponse({ sessionId: sessionIdRef.current, termId: p.termId, isCorrect, userAnswer: answer });
      }
    } catch {
      toast.error("Couldn't grade that — showing the ideal answer anyway.");
    } finally {
      setGrading(false);
      setRevealed(true);
    }
  }

  function handleNext() {
    setAnswer("");
    setRevealed(false);
    setGrade(null);
    setIndex((i) => i + 1);
  }

  if (terms.length === 0) return <p className="p-6 text-sm text-muted-foreground">Add some terms first.</p>;
  if (prompts === null) {
    return (
      <div className="flex items-center justify-center p-16 text-sm text-muted-foreground">
        <Loader2 className="mr-2 size-4 animate-spin" /> Preparing prompts…
      </div>
    );
  }

  const p = prompts[index];
  const done = index >= prompts.length;

  if (done) {
    return (
      <div className="mx-auto max-w-md space-y-3 p-6 text-center">
        <PartyPopper className="mx-auto size-10 text-primary" />
        <p className="font-display text-lg font-semibold">Active recall complete</p>
        <Button onClick={() => window.location.reload()}>Study again</Button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-5 p-6">
      <div className="flex items-center justify-between text-sm text-muted-foreground">
        <span>Active Recall</span>
        <span>{index + 1} / {prompts.length}</span>
      </div>
      <Progress value={(index / prompts.length) * 100} className="h-1.5" />

      <Card className="space-y-4 rounded-2xl p-6">
        <FormattedText className="font-display text-lg font-semibold [&_p]:font-display [&_p]:text-lg [&_p]:font-semibold">{p.prompt}</FormattedText>
        <Textarea
          value={answer}
          onChange={(e) => setAnswer(e.target.value)}
          disabled={revealed}
          placeholder="Write your answer from memory before revealing…"
          className="min-h-28"
        />

        {!revealed ? (
          <Button onClick={handleReveal} disabled={grading || !answer.trim()} className="gap-2">
            {grading ? <Loader2 className="size-4 animate-spin" /> : <Eye className="size-4" />}
            Reveal answer
          </Button>
        ) : (
          <div className="space-y-3 border-t border-border pt-4">
            {grade && (
              <p className="text-sm font-medium capitalize">
                {grade.verdict.replace("_", " ")} — <span className="font-normal text-muted-foreground">{grade.feedback}</span>
              </p>
            )}
            <div>
              <p className="text-xs uppercase tracking-wide text-muted-foreground">Ideal answer</p>
              <FormattedText className="mt-1 text-sm [&_p]:text-sm">{p.idealAnswer}</FormattedText>
            </div>
            {grade && grade.missingPoints.length > 0 && (
              <div>
                <p className="text-xs uppercase tracking-wide text-muted-foreground">You missed</p>
                <ul className="mt-1 list-inside list-disc text-sm text-muted-foreground">
                  {grade.missingPoints.map((mp) => <li key={mp}>{mp}</li>)}
                </ul>
              </div>
            )}
            {p.sourceExcerpt && (
              <p className="flex items-start gap-1.5 text-xs italic text-muted-foreground">
                <Quote className="mt-0.5 size-3 shrink-0" /> {p.sourceExcerpt}
              </p>
            )}
            <Button size="sm" onClick={handleNext} className="gap-1.5">
              Next <ArrowRight className="size-3.5" />
            </Button>
          </div>
        )}
      </Card>
    </div>
  );
}
