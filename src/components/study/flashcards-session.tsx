"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Shuffle, RotateCcw, Star, ChevronLeft, ChevronRight, Quote, PartyPopper } from "lucide-react";
import { startSession, recordResponse, endSession } from "@/server/sessions";
import { updateTerm } from "@/server/study-sets";
import { cn } from "@/lib/utils";
import { FormattedText } from "./formatted-text";

export type FlashcardTerm = {
  id: string;
  term: string;
  definition: string;
  example: string | null;
  notes: string | null;
  isStarred: boolean;
  masteryLevel?: string;
};

type Filter = "all" | "starred" | "weak";
type Order = "term_first" | "definition_first";
type Mark = "know" | "unsure" | "dont_know";

function shuffleArr<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function FlashcardsSession({ studySetId, terms }: { studySetId: string; terms: FlashcardTerm[] }) {
  // globals.css's prefers-reduced-motion guard is a CSS media query — it can't reach
  // framer-motion, which animates via the Web Animations API, not CSS transitions.
  const prefersReducedMotion = useReducedMotion();
  const [filter, setFilter] = useState<Filter>("all");
  const [order, setOrder] = useState<Order>("term_first");
  const [deck, setDeck] = useState<FlashcardTerm[]>(terms);
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [marks, setMarks] = useState<Record<string, Mark>>({});
  const [starred, setStarred] = useState<Record<string, boolean>>(() => Object.fromEntries(terms.map((t) => [t.id, t.isStarred])));
  const sessionIdRef = useRef<string | null>(null);
  const seenAtRef = useRef<number>(0);

  useEffect(() => {
    seenAtRef.current = Date.now();
    startSession({ studySetId, mode: "flashcards" }).then((s) => {
      sessionIdRef.current = s.id;
    });
    return () => {
      if (sessionIdRef.current) endSession(sessionIdRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function applyFilter(next: Filter) {
    setFilter(next);
    let filtered = terms;
    if (next === "starred") filtered = terms.filter((t) => starred[t.id]);
    if (next === "weak") filtered = terms.filter((t) => t.masteryLevel === "new" || t.masteryLevel === "learning");
    setDeck(filtered.length ? filtered : terms);
    setIndex(0);
    setFlipped(false);
  }

  const current = deck[index];
  const progressPct = deck.length ? Math.round(((index + 1) / deck.length) * 100) : 0;
  const done = deck.length > 0 && index >= deck.length;

  const goNext = useCallback(() => {
    setFlipped(false);
    setIndex((i) => Math.min(i + 1, deck.length));
  }, [deck.length]);

  const goPrev = useCallback(() => {
    setFlipped(false);
    setIndex((i) => Math.max(i - 1, 0));
  }, []);

  const mark = useCallback(
    (m: Mark) => {
      if (!current) return;
      setMarks((prev) => ({ ...prev, [current.id]: m }));
      const responseTimeMs = Date.now() - seenAtRef.current;
      if (sessionIdRef.current) {
        recordResponse({
          sessionId: sessionIdRef.current,
          termId: current.id,
          isCorrect: m === "know",
          confidence: m,
          responseTimeMs,
        });
      }
      seenAtRef.current = Date.now();
      goNext();
    },
    [current, goNext]
  );

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (done) return;
      if (e.code === "Space") {
        e.preventDefault();
        setFlipped((f) => !f);
      } else if (e.key === "ArrowRight") goNext();
      else if (e.key === "ArrowLeft") goPrev();
      else if (e.key === "1") mark("dont_know");
      else if (e.key === "2") mark("unsure");
      else if (e.key === "3") mark("know");
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [done, goNext, goPrev, mark]);

  function handleShuffle() {
    setDeck((d) => shuffleArr(d));
    setIndex(0);
    setFlipped(false);
  }

  function handleRestart() {
    setIndex(0);
    setFlipped(false);
    setMarks({});
  }

  function toggleStar() {
    if (!current) return;
    const next = !starred[current.id];
    setStarred((prev) => ({ ...prev, [current.id]: next }));
    updateTerm(current.id, { isStarred: next });
  }

  const summary = useMemo(() => {
    const values = Object.values(marks);
    return {
      know: values.filter((v) => v === "know").length,
      unsure: values.filter((v) => v === "unsure").length,
      dontKnow: values.filter((v) => v === "dont_know").length,
    };
  }, [marks]);

  if (deck.length === 0) {
    return <p className="p-6 text-sm text-muted-foreground">No cards to study yet.</p>;
  }

  return (
    <div className="mx-auto max-w-2xl space-y-5 p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Select value={filter} onValueChange={(v) => applyFilter(v as Filter)}>
            <SelectTrigger className="h-8 w-40 text-xs"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All cards</SelectItem>
              <SelectItem value="starred">Starred only</SelectItem>
              <SelectItem value="weak">Weak terms</SelectItem>
            </SelectContent>
          </Select>
          <Select value={order} onValueChange={(v) => setOrder(v as Order)}>
            <SelectTrigger className="h-8 w-44 text-xs"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="term_first">Term first</SelectItem>
              <SelectItem value="definition_first">Definition first</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="icon" className="size-8" onClick={handleShuffle} title="Shuffle">
            <Shuffle className="size-4" />
          </Button>
          <Button variant="ghost" size="icon" className="size-8" onClick={handleRestart} title="Restart">
            <RotateCcw className="size-4" />
          </Button>
        </div>
      </div>

      <Progress value={progressPct} className="h-1.5" />

      {done ? (
        <div className="flex flex-col items-center gap-4 rounded-2xl border border-border bg-card py-16 text-center">
          <PartyPopper className="size-10 text-primary" />
          <div>
            <p className="font-display text-lg font-semibold">Deck complete</p>
            <p className="mt-1 text-sm text-muted-foreground">
              {summary.know} know · {summary.unsure} unsure · {summary.dontKnow} don&apos;t know
            </p>
          </div>
          <Button onClick={handleRestart}>Study again</Button>
        </div>
      ) : (
        <>
          <div className="relative h-80 [perspective:1200px]" onClick={() => setFlipped((f) => !f)}>
            <AnimatePresence mode="wait">
              <motion.div
                key={current.id}
                initial={{ opacity: 0, x: prefersReducedMotion ? 0 : 24 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: prefersReducedMotion ? 0 : -24 }}
                transition={{ duration: prefersReducedMotion ? 0 : 0.18 }}
                className="absolute inset-0"
              >
                <motion.div
                  animate={{ rotateY: flipped ? 180 : 0 }}
                  transition={{ duration: prefersReducedMotion ? 0 : 0.35 }}
                  className="relative size-full cursor-pointer [transform-style:preserve-3d]"
                >
                  <div className="absolute inset-0 flex flex-col items-center justify-center rounded-3xl border border-border bg-card p-8 text-center shadow-sm [backface-visibility:hidden]">
                    <span className="absolute right-4 top-4 text-xs text-muted-foreground">{index + 1} / {deck.length}</span>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="absolute left-4 top-4 size-8"
                      onClick={(e) => { e.stopPropagation(); toggleStar(); }}
                    >
                      <Star className={starred[current.id] ? "size-4 fill-amber-400 text-amber-400" : "size-4"} />
                    </Button>
                    <p className="font-display text-2xl font-semibold">
                      {order === "term_first" ? current.term : current.definition}
                    </p>
                    <p className="mt-4 text-xs text-muted-foreground">Click or press Space to flip</p>
                  </div>
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 overflow-y-auto rounded-3xl border border-primary/30 bg-primary/5 p-8 text-center [backface-visibility:hidden] [transform:rotateY(180deg)]">
                    {order === "term_first" ? (
                      <FormattedText className="font-medium [&_p]:font-medium">{current.definition}</FormattedText>
                    ) : (
                      <p className="font-medium">{current.term}</p>
                    )}
                    {current.example && (
                      <div className="flex items-start gap-1.5 text-sm text-muted-foreground">
                        <Quote className="mt-0.5 size-3 shrink-0" />
                        <FormattedText className="italic [&_p]:italic">{current.example}</FormattedText>
                      </div>
                    )}
                  </div>
                </motion.div>
              </motion.div>
            </AnimatePresence>
          </div>

          <div className="flex items-center justify-between">
            <Button variant="outline" size="icon" onClick={goPrev} disabled={index === 0}>
              <ChevronLeft className="size-4" />
            </Button>
            <div className="flex gap-2">
              <Button variant="outline" className={cn("border-rose-300 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950")} onClick={() => mark("dont_know")}>
                Don&apos;t know <kbd className="ml-1.5 text-[10px] opacity-60">1</kbd>
              </Button>
              <Button variant="outline" className={cn("border-amber-300 text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-950")} onClick={() => mark("unsure")}>
                Unsure <kbd className="ml-1.5 text-[10px] opacity-60">2</kbd>
              </Button>
              <Button variant="outline" className={cn("border-emerald-300 text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950")} onClick={() => mark("know")}>
                Know <kbd className="ml-1.5 text-[10px] opacity-60">3</kbd>
              </Button>
            </div>
            <Button variant="outline" size="icon" onClick={goNext} disabled={index >= deck.length - 1}>
              <ChevronRight className="size-4" />
            </Button>
          </div>
        </>
      )}
    </div>
  );
}
