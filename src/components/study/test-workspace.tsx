"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Loader2, Sparkles } from "lucide-react";
import { generateQuestionsForSet } from "@/server/study-sets";
import { TestRunner, type TestQuestion } from "./test-runner";

type Mode = "practice" | "exam" | "timed";

const TYPE_OPTIONS = [
  { id: "multiple_choice", label: "Multiple choice" },
  { id: "true_false", label: "True / False" },
  { id: "written", label: "Written" },
  { id: "fill_blank", label: "Fill in the blank" },
  { id: "short_answer", label: "Short answer" },
];

export function TestWorkspace({ studySetId, existingQuestions }: { studySetId: string; existingQuestions: TestQuestion[] }) {
  const [count, setCount] = useState("20");
  const [customCount, setCustomCount] = useState("15");
  const [types, setTypes] = useState<string[]>(["multiple_choice", "true_false", "short_answer"]);
  const [difficulty, setDifficulty] = useState("mixed");
  const [mode, setMode] = useState<Mode>("practice");
  const [timerMinutes, setTimerMinutes] = useState("10");
  const [pool, setPool] = useState<TestQuestion[]>(existingQuestions);
  const [generating, startGenerating] = useTransition();
  const [active, setActive] = useState<{ questions: TestQuestion[]; mode: Mode; timerMinutes?: number } | null>(null);

  const targetCount = count === "custom" ? Number(customCount) || 10 : Number(count);

  function toggleType(id: string) {
    setTypes((prev) => (prev.includes(id) ? prev.filter((t) => t !== id) : [...prev, id]));
  }

  function startTest(questions: TestQuestion[]) {
    setActive({ questions, mode, timerMinutes: mode === "timed" ? Number(timerMinutes) : undefined });
  }

  async function handleGenerate() {
    const usable = pool.filter((q) => types.includes(q.type) && (difficulty === "mixed" || q.difficulty === difficulty));
    if (usable.length >= targetCount) {
      startTest(shuffle(usable).slice(0, targetCount));
      return;
    }
    startGenerating(async () => {
      try {
        const generated = await generateQuestionsForSet(studySetId, {
          count: targetCount - usable.length + 5,
          types,
          difficulty,
        });
        const nextPool = [...pool, ...(generated as unknown as TestQuestion[])];
        setPool(nextPool);
        const nextUsable = nextPool.filter((q) => types.includes(q.type) && (difficulty === "mixed" || q.difficulty === difficulty));
        startTest(shuffle(nextUsable).slice(0, targetCount));
      } catch {
        toast.error("Couldn't generate questions. Try again.");
      }
    });
  }

  if (active) {
    return (
      <TestRunner
        studySetId={studySetId}
        questions={active.questions}
        mode={active.mode}
        timerMinutes={active.timerMinutes}
        onExit={() => setActive(null)}
      />
    );
  }

  return (
    <Card className="mx-auto max-w-2xl space-y-6 rounded-2xl p-6">
      <div>
        <Label className="mb-2 block text-sm">Number of questions</Label>
        <div className="flex flex-wrap gap-2">
          {["10", "20", "30", "50", "custom"].map((c) => (
            <Button key={c} type="button" size="sm" variant={count === c ? "default" : "outline"} onClick={() => setCount(c)}>
              {c === "custom" ? "Custom" : c}
            </Button>
          ))}
          {count === "custom" && (
            <Input className="w-20" type="number" min={1} max={200} value={customCount} onChange={(e) => setCustomCount(e.target.value)} />
          )}
        </div>
      </div>

      <div>
        <Label className="mb-2 block text-sm">Question types</Label>
        <div className="grid grid-cols-2 gap-2">
          {TYPE_OPTIONS.map((opt) => (
            <label key={opt.id} className="flex items-center gap-2 text-sm">
              <Checkbox checked={types.includes(opt.id)} onCheckedChange={() => toggleType(opt.id)} />
              {opt.label}
            </label>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label className="mb-2 block text-sm">Difficulty</Label>
          <Select value={difficulty} onValueChange={setDifficulty}>
            <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="easy">Easy</SelectItem>
              <SelectItem value="medium">Medium</SelectItem>
              <SelectItem value="hard">Hard</SelectItem>
              <SelectItem value="mixed">Mixed</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label className="mb-2 block text-sm">Test mode</Label>
          <Select value={mode} onValueChange={(v) => setMode(v as Mode)}>
            <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="practice">Practice (instant feedback)</SelectItem>
              <SelectItem value="exam">Exam (feedback at end)</SelectItem>
              <SelectItem value="timed">Timed exam</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {mode === "timed" && (
        <div>
          <Label className="mb-2 block text-sm">Time limit (minutes)</Label>
          <Input type="number" min={1} max={180} value={timerMinutes} onChange={(e) => setTimerMinutes(e.target.value)} className="w-24" />
        </div>
      )}

      <Button onClick={handleGenerate} disabled={generating || types.length === 0} className="w-full gap-2">
        {generating ? <Loader2 className="size-4 animate-spin" /> : <Sparkles className="size-4" />}
        {generating ? "Preparing questions…" : "Start Test"}
      </Button>
    </Card>
  );
}

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
