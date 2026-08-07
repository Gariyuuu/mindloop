"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { CheckCircle2, XCircle, Clock, ArrowLeft, RotateCcw } from "lucide-react";
import { startSession, recordResponse, endSession } from "@/server/sessions";
import { FormattedText } from "./formatted-text";

export type TestQuestion = {
  id: string;
  type: string;
  prompt: string;
  choices: string[] | null;
  answer: string;
  explanation: string | null;
  difficulty: string;
  topic: string | null;
};

type Mode = "practice" | "exam" | "timed";

function isCorrectAnswer(q: TestQuestion, given: string): boolean {
  if (q.type === "true_false" || q.type === "multiple_choice") {
    return given.trim().toLowerCase() === q.answer.trim().toLowerCase();
  }
  // written / fill_blank / short_answer: lenient keyword overlap check
  const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9 ]/g, "").trim();
  const g = norm(given);
  const a = norm(q.answer);
  if (!g) return false;
  if (g === a) return true;
  const aWords = a.split(" ").filter((w) => w.length > 3);
  if (aWords.length === 0) return g.includes(a) || a.includes(g);
  const hits = aWords.filter((w) => g.includes(w)).length;
  return hits / aWords.length >= 0.6;
}

export function TestRunner({
  studySetId,
  questions,
  mode,
  timerMinutes,
  onExit,
}: {
  studySetId: string;
  questions: TestQuestion[];
  mode: Mode;
  timerMinutes?: number;
  onExit: () => void;
}) {
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [revealed, setRevealed] = useState(false);
  const [finished, setFinished] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState((timerMinutes ?? 0) * 60);
  const sessionIdRef = useRef<string | null>(null);

  const handleFinish = useCallback(async () => {
    setFinished(true);
    const results = questions.map((qq) => ({ q: qq, given: answers[qq.id] ?? "", correct: isCorrectAnswer(qq, answers[qq.id] ?? "") }));
    for (const r of results) {
      if (sessionIdRef.current) {
        await recordResponse({ sessionId: sessionIdRef.current, questionId: r.q.id, isCorrect: r.correct, userAnswer: r.given });
      }
    }
    const score = Math.round((results.filter((r) => r.correct).length / results.length) * 100);
    if (sessionIdRef.current) endSession(sessionIdRef.current, { score });
  }, [questions, answers]);

  useEffect(() => {
    startSession({ studySetId, mode: "test" }).then((s) => (sessionIdRef.current = s.id));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (mode !== "timed" || finished) return;
    if (secondsLeft <= 0) {
      const t = setTimeout(() => handleFinish(), 0);
      return () => clearTimeout(t);
    }
    const t = setTimeout(() => setSecondsLeft((s) => s - 1), 1000);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [secondsLeft, mode, finished]);

  const q = questions[index];
  const immediateFeedback = mode === "practice";

  function submitAnswer(value: string) {
    setAnswers((prev) => ({ ...prev, [q.id]: value }));
    if (immediateFeedback) setRevealed(true);
  }

  function goNext() {
    setRevealed(false);
    if (index >= questions.length - 1) {
      handleFinish();
    } else {
      setIndex((i) => i + 1);
    }
  }

  const results = useMemo(
    () => questions.map((qq) => ({ q: qq, given: answers[qq.id] ?? "", correct: isCorrectAnswer(qq, answers[qq.id] ?? "") })),
    [questions, answers]
  );

  if (finished) {
    const correct = results.filter((r) => r.correct).length;
    const pct = Math.round((correct / results.length) * 100);
    const topicMap = new Map<string, { correct: number; total: number }>();
    for (const r of results) {
      const topic = r.q.topic ?? "General";
      const cur = topicMap.get(topic) ?? { correct: 0, total: 0 };
      cur.total++;
      if (r.correct) cur.correct++;
      topicMap.set(topic, cur);
    }
    const missed = results.filter((r) => !r.correct);

    return (
      <div className="mx-auto max-w-2xl space-y-6 p-6">
        <Card className="rounded-2xl p-6 text-center">
          <p className="font-display text-4xl font-bold">{pct}%</p>
          <p className="mt-1 text-sm text-muted-foreground">{correct} of {results.length} correct</p>
        </Card>

        <div>
          <h3 className="mb-2 font-display font-semibold">Topic breakdown</h3>
          <div className="space-y-1.5">
            {[...topicMap.entries()].map(([topic, s]) => (
              <div key={topic} className="flex items-center justify-between rounded-xl border border-border px-3 py-2 text-sm">
                <span>{topic}</span>
                <span className="text-muted-foreground">{Math.round((s.correct / s.total) * 100)}% ({s.correct}/{s.total})</span>
              </div>
            ))}
          </div>
        </div>

        {missed.length > 0 && (
          <div>
            <h3 className="mb-2 font-display font-semibold">Questions missed</h3>
            <div className="space-y-2">
              {missed.map((r) => (
                <Card key={r.q.id} className="rounded-xl p-3">
                  <FormattedText className="text-sm font-medium [&_p]:text-sm [&_p]:font-medium">{r.q.prompt}</FormattedText>
                  <p className="mt-1 text-xs text-rose-600">Your answer: {r.given || "(blank)"}</p>
                  <p className="text-xs text-emerald-600">Correct: {r.q.answer}</p>
                  {r.q.explanation && <FormattedText className="mt-1 text-xs text-muted-foreground [&_p]:text-xs [&_p]:text-muted-foreground">{r.q.explanation}</FormattedText>}
                </Card>
              ))}
            </div>
          </div>
        )}

        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={onExit} className="gap-1.5">
            <ArrowLeft className="size-3.5" /> Back to test setup
          </Button>
          {missed.length > 0 && (
            <StudyMistakesButton studySetId={studySetId} questions={missed.map((m) => m.q)} />
          )}
        </div>
      </div>
    );
  }

  if (!q) return null;

  return (
    <div className="mx-auto max-w-2xl space-y-5 p-6">
      <div className="flex items-center justify-between text-sm text-muted-foreground">
        <span>Question {index + 1} of {questions.length}</span>
        {mode === "timed" && (
          <span className="flex items-center gap-1 font-medium text-foreground">
            <Clock className="size-3.5" /> {Math.floor(secondsLeft / 60)}:{String(secondsLeft % 60).padStart(2, "0")}
          </span>
        )}
      </div>
      <Progress value={(index / questions.length) * 100} className="h-1.5" />

      <Card className="space-y-4 rounded-2xl p-6">
        <div className="flex items-center gap-2">
          <Badge variant="secondary" className="text-[10px] capitalize">{q.type.replace("_", " ")}</Badge>
          {q.topic && <Badge variant="outline" className="text-[10px]">{q.topic}</Badge>}
        </div>
        <FormattedText className="font-display text-lg font-semibold [&_p]:font-display [&_p]:text-lg [&_p]:font-semibold">{q.prompt}</FormattedText>

        {(q.type === "multiple_choice" || q.type === "true_false") && q.choices ? (
          <div className="grid gap-2">
            {q.choices.map((c) => {
              const state = !revealed
                ? "idle"
                : c === q.answer
                ? "correct"
                : c === answers[q.id]
                ? "incorrect"
                : "muted";
              return (
                <button
                  key={c}
                  disabled={revealed}
                  onClick={() => submitAnswer(c)}
                  className={
                    "rounded-xl border px-4 py-2.5 text-left text-sm transition-colors " +
                    (state === "idle"
                      ? "border-border hover:border-primary/50 hover:bg-accent"
                      : state === "correct"
                      ? "border-emerald-400 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                      : state === "incorrect"
                      ? "border-rose-400 bg-rose-500/10 text-rose-700 dark:text-rose-400"
                      : "border-border opacity-50")
                  }
                >
                  <FormattedText className="[&_p]:text-sm">{c}</FormattedText>
                </button>
              );
            })}
          </div>
        ) : (
          <div className="space-y-2">
            <Input
              value={answers[q.id] ?? ""}
              disabled={revealed}
              onChange={(e) => setAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))}
              placeholder="Type your answer…"
              onKeyDown={(e) => e.key === "Enter" && !revealed && submitAnswer(answers[q.id] ?? "")}
            />
            {!revealed && <Button size="sm" onClick={() => submitAnswer(answers[q.id] ?? "")}>Submit</Button>}
          </div>
        )}

        {revealed && (
          <div className="border-t border-border pt-4">
            <p className={`flex items-center gap-1.5 text-sm font-medium ${isCorrectAnswer(q, answers[q.id] ?? "") ? "text-emerald-600" : "text-rose-600"}`}>
              {isCorrectAnswer(q, answers[q.id] ?? "") ? <CheckCircle2 className="size-4" /> : <XCircle className="size-4" />}
              {isCorrectAnswer(q, answers[q.id] ?? "") ? "Correct" : `Correct answer: ${q.answer}`}
            </p>
            {q.explanation && <FormattedText className="mt-1 text-xs text-muted-foreground [&_p]:text-xs [&_p]:text-muted-foreground">{q.explanation}</FormattedText>}
          </div>
        )}
      </Card>

      <div className="flex justify-between">
        <Button variant="ghost" onClick={onExit} className="gap-1.5">
          <ArrowLeft className="size-3.5" /> Exit
        </Button>
        {(revealed || !immediateFeedback) && (
          <Button onClick={goNext}>{index >= questions.length - 1 ? "Finish" : "Next"}</Button>
        )}
      </div>
    </div>
  );
}

function StudyMistakesButton({ studySetId, questions }: { studySetId: string; questions: TestQuestion[] }) {
  const [retry, setRetry] = useState(false);
  if (retry) {
    return <TestRunner studySetId={studySetId} questions={questions} mode="practice" onExit={() => setRetry(false)} />;
  }
  return (
    <Button onClick={() => setRetry(true)} className="gap-1.5">
      <RotateCcw className="size-3.5" /> Study My Mistakes
    </Button>
  );
}
