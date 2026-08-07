"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { CheckCircle2, XCircle, PartyPopper, Loader2 } from "lucide-react";
import { buildLearnQueue, type LearnItem, type LearnTerm } from "@/lib/study/learn-generator";
import { levelForStreak, nextStreak, MASTERY_LABEL } from "@/lib/mastery";
import { startSession, recordResponse, endSession } from "@/server/sessions";
import { gradeWrittenRecall } from "@/server/grading";
import { FormattedText } from "./formatted-text";

export function LearnSession({ studySetId, terms }: { studySetId: string; terms: LearnTerm[] }) {
  const [streaks, setStreaks] = useState<Record<string, number>>(() =>
    Object.fromEntries(terms.map((t) => [t.id, t.masteryLevel === "mastered" ? 8 : t.masteryLevel === "strong" ? 5 : t.masteryLevel === "familiar" ? 3 : t.masteryLevel === "learning" ? 1 : 0]))
  );
  const [queue, setQueue] = useState<LearnItem[] | null>(null);
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  const [tfAnswer, setTfAnswer] = useState<boolean | null>(null);
  const [textAnswer, setTextAnswer] = useState("");
  const [revealed, setRevealed] = useState(false);
  const [grading, setGrading] = useState(false);
  const [feedback, setFeedback] = useState<{ correct: boolean; text?: string } | null>(null);
  const sessionIdRef = useRef<string | null>(null);
  const seenAt = useRef(0);

  useEffect(() => {
    seenAt.current = Date.now();
    // Randomized client-only: building the queue during render would run once on
    // the server and again on the client with a different random seed, causing a
    // hydration mismatch. Generating it post-mount keeps SSR output deterministic.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setQueue(buildLearnQueue(terms));
    startSession({ studySetId, mode: "learn" }).then((s) => (sessionIdRef.current = s.id));
    return () => {
      if (sessionIdRef.current) endSession(sessionIdRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const mastered = useMemo(() => Object.values(streaks).filter((s) => levelForStreak(s) === "mastered").length, [streaks]);

  const record = useCallback((termId: string, isCorrect: boolean) => {
    setStreaks((prev) => ({ ...prev, [termId]: nextStreak(prev[termId] ?? 0, isCorrect) }));
    if (sessionIdRef.current) {
      recordResponse({ sessionId: sessionIdRef.current, termId, isCorrect, responseTimeMs: Date.now() - seenAt.current });
    }
  }, []);

  function next() {
    seenAt.current = Date.now();
    setSelected(null);
    setTfAnswer(null);
    setTextAnswer("");
    setRevealed(false);
    setFeedback(null);
    setIndex((i) => i + 1);
  }

  function handleChoice(choice: string) {
    if (revealed || !item || (item.kind !== "mc_def" && item.kind !== "mc_term")) return;
    setSelected(choice);
    setRevealed(true);
    const correct = choice === item.answer;
    setFeedback({ correct });
    record(item.termId, correct);
  }

  function handleTF(value: boolean) {
    if (revealed || item?.kind !== "true_false") return;
    setTfAnswer(value);
    setRevealed(true);
    const correct = value === item.answer;
    setFeedback({ correct });
    record(item.termId, correct);
  }

  function handleFillBlank() {
    if (revealed || item?.kind !== "fill_blank") return;
    const correct = textAnswer.trim().toLowerCase() === item.answer.trim().toLowerCase();
    setRevealed(true);
    setFeedback({ correct });
    record(item.termId, correct);
  }

  async function handleWrittenSubmit() {
    if (revealed || item?.kind !== "written" || !textAnswer.trim()) return;
    setGrading(true);
    try {
      const grade = await gradeWrittenRecall({ prompt: item.prompt, idealAnswer: item.idealAnswer, userAnswer: textAnswer });
      const correct = grade.verdict === "correct" || grade.verdict === "mostly_correct";
      setRevealed(true);
      setFeedback({ correct, text: grade.feedback });
      record(item.termId, correct);
    } catch {
      toast.error("Couldn't grade that answer, marking for review.");
      setRevealed(true);
      setFeedback({ correct: false });
      record(item.termId, false);
    } finally {
      setGrading(false);
    }
  }

  if (terms.length === 0) return <p className="p-6 text-sm text-muted-foreground">Add some terms first.</p>;
  if (queue === null) {
    return (
      <div className="flex items-center justify-center p-16 text-sm text-muted-foreground">
        <Loader2 className="mr-2 size-4 animate-spin" /> Preparing your round…
      </div>
    );
  }

  const item = queue[index];
  const done = index >= queue.length;

  return (
    <div className="mx-auto max-w-2xl space-y-5 p-6">
      <div className="flex items-center justify-between text-sm">
        <span className="text-muted-foreground">{mastered} / {terms.length} concepts mastered</span>
        <span className="text-muted-foreground">{Math.min(index, queue.length)} / {queue.length}</span>
      </div>
      <Progress value={(Math.min(index, queue.length) / Math.max(1, queue.length)) * 100} className="h-1.5" />

      {done ? (
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-border bg-card py-16 text-center">
          <PartyPopper className="size-10 text-primary" />
          <p className="font-display text-lg font-semibold">Round complete</p>
          <p className="text-sm text-muted-foreground">{mastered} of {terms.length} concepts mastered so far.</p>
          <Button
            onClick={() => {
              setQueue(buildLearnQueue(terms));
              setIndex(0);
            }}
          >
            Study more
          </Button>
        </div>
      ) : (
        <Card className="space-y-5 rounded-2xl p-6">
          {item.kind === "mc_def" && (
            <>
              <p className="text-xs uppercase tracking-wide text-muted-foreground">What&apos;s the definition of</p>
              <p className="font-display text-xl font-semibold">{item.prompt}</p>
              <div className="grid gap-2">
                {item.choices.map((c) => (
                  <ChoiceButton key={c} label={c} onClick={() => handleChoice(c)} state={choiceState(revealed, c, item.answer, selected)} />
                ))}
              </div>
            </>
          )}

          {item.kind === "mc_term" && (
            <>
              <p className="text-xs uppercase tracking-wide text-muted-foreground">Which term matches this definition?</p>
              <FormattedText className="font-display text-xl font-semibold [&_p]:font-display [&_p]:text-xl [&_p]:font-semibold">{item.prompt}</FormattedText>
              <div className="grid gap-2">
                {item.choices.map((c) => (
                  <ChoiceButton key={c} label={c} onClick={() => handleChoice(c)} state={choiceState(revealed, c, item.answer, selected)} />
                ))}
              </div>
            </>
          )}

          {item.kind === "true_false" && (
            <>
              <p className="text-xs uppercase tracking-wide text-muted-foreground">True or false?</p>
              <FormattedText className="font-display text-xl font-semibold [&_p]:font-display [&_p]:text-xl [&_p]:font-semibold">{item.statement}</FormattedText>
              <div className="flex gap-2">
                <Button className="flex-1" variant={tfAnswer === true ? "default" : "outline"} disabled={revealed} onClick={() => handleTF(true)}>True</Button>
                <Button className="flex-1" variant={tfAnswer === false ? "default" : "outline"} disabled={revealed} onClick={() => handleTF(false)}>False</Button>
              </div>
              {revealed && <p className="text-sm text-muted-foreground">Correct answer: {item.answer ? "True" : "False"}</p>}
            </>
          )}

          {item.kind === "fill_blank" && (
            <>
              <p className="text-xs uppercase tracking-wide text-muted-foreground">Fill in the blank</p>
              <p className="font-display text-lg font-semibold">{item.prompt}</p>
              <Input value={textAnswer} onChange={(e) => setTextAnswer(e.target.value)} disabled={revealed} placeholder="Type the missing term…" onKeyDown={(e) => e.key === "Enter" && handleFillBlank()} />
              {!revealed && <Button onClick={handleFillBlank}>Check</Button>}
              {revealed && <p className="text-sm text-muted-foreground">Correct answer: {item.answer}</p>}
            </>
          )}

          {item.kind === "written" && (
            <>
              <p className="text-xs uppercase tracking-wide text-muted-foreground">Explain from memory</p>
              <p className="font-display text-lg font-semibold">{item.prompt}</p>
              <Input value={textAnswer} onChange={(e) => setTextAnswer(e.target.value)} disabled={revealed || grading} placeholder="Type your explanation…" onKeyDown={(e) => e.key === "Enter" && handleWrittenSubmit()} />
              {!revealed && (
                <Button onClick={handleWrittenSubmit} disabled={grading || !textAnswer.trim()} className="gap-2">
                  {grading && <Loader2 className="size-3.5 animate-spin" />} Submit
                </Button>
              )}
              {revealed && feedback?.text && <p className="text-sm text-muted-foreground">{feedback.text}</p>}
              {revealed && (
                <p className="text-sm text-muted-foreground">
                  Ideal answer: <FormattedText className="inline [&_p]:inline">{item.idealAnswer}</FormattedText>
                </p>
              )}
            </>
          )}

          {revealed && (
            <div className="flex items-center justify-between border-t border-border pt-4">
              <span className={`flex items-center gap-1.5 text-sm font-medium ${feedback?.correct ? "text-emerald-600" : "text-rose-600"}`}>
                {feedback?.correct ? <CheckCircle2 className="size-4" /> : <XCircle className="size-4" />}
                {feedback?.correct ? "Correct" : "Not quite"}
                <span className="ml-2 text-xs font-normal text-muted-foreground">
                  {MASTERY_LABEL[levelForStreak(streaks[item.termId] ?? 0)]}
                </span>
              </span>
              <Button size="sm" onClick={next}>Continue</Button>
            </div>
          )}
        </Card>
      )}
    </div>
  );
}

function choiceState(revealed: boolean, choice: string, answer: string, selected: string | null): "idle" | "correct" | "incorrect" | "muted" {
  if (!revealed) return "idle";
  if (choice === answer) return "correct";
  if (choice === selected) return "incorrect";
  return "muted";
}

function ChoiceButton({ label, onClick, state }: { label: string; onClick: () => void; state: "idle" | "correct" | "incorrect" | "muted" }) {
  const cls = {
    idle: "border-border hover:border-primary/50 hover:bg-accent",
    correct: "border-emerald-400 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
    incorrect: "border-rose-400 bg-rose-500/10 text-rose-700 dark:text-rose-400",
    muted: "border-border opacity-50",
  }[state];
  return (
    <button
      onClick={onClick}
      disabled={state !== "idle"}
      className={`rounded-xl border px-4 py-2.5 text-left text-sm transition-colors ${cls}`}
    >
      <FormattedText className="[&_p]:text-sm">{label}</FormattedText>
    </button>
  );
}
