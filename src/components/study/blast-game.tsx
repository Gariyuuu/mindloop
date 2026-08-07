"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Zap, Flame, RotateCcw } from "lucide-react";
import { recordGameScore } from "@/server/sessions";
import { cn } from "@/lib/utils";

type Term = { id: string; term: string; definition: string };
type Variant = "60s" | "180s" | "endless";

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function makeQuestion(terms: Term[]) {
  const term = terms[Math.floor(Math.random() * terms.length)];
  const others = shuffle(terms.filter((t) => t.id !== term.id)).slice(0, 3);
  return { termId: term.id, prompt: term.term, choices: shuffle([term.definition, ...others.map((o) => o.definition)]), answer: term.definition };
}

export function BlastGame({ studySetId, terms, highScore }: { studySetId: string; terms: Term[]; highScore: number }) {
  const [variant, setVariant] = useState<Variant>("60s");
  const [playing, setPlaying] = useState(false);
  const [question, setQuestion] = useState<ReturnType<typeof makeQuestion> | null>(null);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [multiplier, setMultiplier] = useState(1);
  const [accuracy, setAccuracy] = useState({ correct: 0, total: 0 });
  const [timeLeft, setTimeLeft] = useState(60);
  const [qTimeLeft, setQTimeLeft] = useState(6000);
  const [flash, setFlash] = useState<"correct" | "incorrect" | null>(null);
  const [best, setBest] = useState(highScore);
  const qDeadline = useRef(0);
  const gameDeadline = useRef(0);
  const rafRef = useRef<number | null>(null);

  const questionDuration = Math.max(2500, 6000 - streak * 150);

  const nextQuestion = useCallback(() => {
    setQuestion(makeQuestion(terms));
    qDeadline.current = Date.now() + questionDuration;
    setQTimeLeft(questionDuration);
  }, [terms, questionDuration]);

  const endGame = useCallback(() => {
    setPlaying(false);
    setQuestion(null);
    recordGameScore({ studySetId, mode: "blast", variant, score }).then(() => {
      if (score > best) setBest(score);
    });
  }, [studySetId, variant, score, best]);

  useEffect(() => {
    if (!playing) return;
    function tick() {
      const now = Date.now();
      setQTimeLeft(Math.max(0, qDeadline.current - now));
      if (variant !== "endless") {
        setTimeLeft(Math.max(0, Math.ceil((gameDeadline.current - now) / 1000)));
        if (now >= gameDeadline.current) {
          endGame();
          return;
        }
      }
      if (now >= qDeadline.current) {
        handleAnswer(null);
        return;
      }
      rafRef.current = requestAnimationFrame(tick);
    }
    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing, question]);

  function start() {
    setScore(0);
    setStreak(0);
    setMultiplier(1);
    setAccuracy({ correct: 0, total: 0 });
    setPlaying(true);
    const durationSec = variant === "60s" ? 60 : variant === "180s" ? 180 : Infinity;
    setTimeLeft(durationSec === Infinity ? 0 : durationSec);
    gameDeadline.current = Date.now() + durationSec * 1000;
    setQuestion(makeQuestion(terms));
    qDeadline.current = Date.now() + 6000;
    setQTimeLeft(6000);
  }

  function handleAnswer(choice: string | null) {
    if (!question) return;
    const correct = choice === question.answer;
    setAccuracy((prev) => ({ correct: prev.correct + (correct ? 1 : 0), total: prev.total + 1 }));
    setFlash(correct ? "correct" : "incorrect");
    setTimeout(() => setFlash(null), 200);

    if (correct) {
      const nextMultiplier = Math.min(5, 1 + Math.floor((streak + 1) / 3));
      setStreak((s) => s + 1);
      setMultiplier(nextMultiplier);
      setScore((s) => s + 10 * nextMultiplier);
    } else {
      setStreak(0);
      setMultiplier(1);
    }
    nextQuestion();
  }

  if (!playing && !question) {
    return (
      <div className="mx-auto max-w-md space-y-5 p-6 text-center">
        <Zap className="mx-auto size-8 text-primary" />
        <h2 className="font-display text-xl font-semibold">Blast</h2>
        <p className="text-sm text-muted-foreground">Answer as fast as you can. Speed increases as your streak grows.</p>
        <div className="flex justify-center gap-2">
          {(["60s", "180s", "endless"] as Variant[]).map((v) => (
            <Button key={v} size="sm" variant={variant === v ? "default" : "outline"} onClick={() => setVariant(v)}>
              {v === "60s" ? "60 sec" : v === "180s" ? "3 min" : "Endless"}
            </Button>
          ))}
        </div>
        <p className="text-xs text-muted-foreground">High score: {best}</p>
        <Button onClick={start}>Start Blast</Button>
      </div>
    );
  }

  if (!playing && question === null && score >= 0 && accuracy.total > 0) {
    return (
      <div className="mx-auto max-w-md space-y-4 p-6 text-center">
        <Flame className="mx-auto size-10 text-amber-500" />
        <p className="text-4xl font-bold tabular-nums">{score}</p>
        <p className="text-sm text-muted-foreground">
          {accuracy.correct}/{accuracy.total} correct ({Math.round((accuracy.correct / accuracy.total) * 100)}%)
        </p>
        {score >= best && score > 0 && <p className="text-sm font-medium text-primary">New high score!</p>}
        <Button
          onClick={() => {
            setAccuracy({ correct: 0, total: 0 });
            start();
          }}
          className="gap-1.5"
        >
          <RotateCcw className="size-3.5" /> Play again
        </Button>
      </div>
    );
  }

  if (!question) return null;

  return (
    <div className={cn("mx-auto max-w-2xl space-y-4 p-6 transition-colors", flash === "correct" && "bg-emerald-500/5", flash === "incorrect" && "bg-rose-500/5")}>
      <div className="flex items-center justify-between text-sm">
        <span className="font-medium">Score: {score}</span>
        <span className="flex items-center gap-1 text-amber-600">
          <Flame className="size-4" /> {multiplier}x
        </span>
        {variant !== "endless" && <span className="font-medium tabular-nums">{timeLeft}s</span>}
      </div>
      <Progress value={(qTimeLeft / questionDuration) * 100} className="h-1.5" />
      <div className="rounded-2xl border border-border bg-card p-6 text-center">
        <p className="font-display text-xl font-semibold">{question.prompt}</p>
      </div>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {question.choices.map((c) => (
          <button
            key={c}
            onClick={() => handleAnswer(c)}
            className="rounded-xl border border-border bg-card px-4 py-3 text-left text-sm transition-colors hover:border-primary/50 hover:bg-accent"
          >
            {c}
          </button>
        ))}
      </div>
      <p className="text-center text-xs text-muted-foreground">Streak: {streak}</p>
    </div>
  );
}
