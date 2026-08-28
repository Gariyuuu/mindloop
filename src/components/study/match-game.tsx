"use client";

import { useCallback, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Trophy, RotateCcw, Timer } from "lucide-react";
import { recordGameScore } from "@/server/sessions";
import { cn } from "@/lib/utils";

type Term = { id: string; term: string; definition: string; matchText: string | null };
type Tile = { key: string; termId: string; text: string; kind: "term" | "definition" };

/** Fallback for sets generated before matchText existed, or when the AI left it blank. */
function shortenDefinition(def: string, max = 70): string {
  const firstClause = def.split(/[.;]/)[0];
  const base = firstClause.length > 8 ? firstClause : def;
  return base.length > max ? `${base.slice(0, max - 1).trimEnd()}…` : base;
}

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function MatchGame({ studySetId, terms, bestTimeMs }: { studySetId: string; terms: Term[]; bestTimeMs: number | null }) {
  const [pairCount, setPairCount] = useState(() => (terms.length >= 10 ? "10" : String(Math.min(5, terms.length))));
  const [playing, setPlaying] = useState(false);
  const [tiles, setTiles] = useState<Tile[]>([]);
  const [selected, setSelected] = useState<Tile | null>(null);
  const [matched, setMatched] = useState<Set<string>>(new Set());
  const [wrongPair, setWrongPair] = useState<[string, string] | null>(null);
  const [startedAt, setStartedAt] = useState<number>(0);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [streak, setStreak] = useState(0);
  const [best, setBest] = useState(bestTimeMs);

  useEffect(() => {
    if (!playing) return;
    const t = setInterval(() => setElapsedMs(Date.now() - startedAt), 100);
    return () => clearInterval(t);
  }, [playing, startedAt]);

  const count = pairCount === "full" ? terms.length : Number(pairCount);
  const complete = matched.size > 0 && matched.size === tiles.length / 2 && tiles.length > 0;

  const finishGame = useCallback(
    (finalElapsedMs: number) => {
      setPlaying(false);
      recordGameScore({ studySetId, mode: "match", variant: `${count}_pairs`, score: count, timeMs: finalElapsedMs }).then(() => {
        setBest((prevBest) => (!prevBest || finalElapsedMs < prevBest ? finalElapsedMs : prevBest));
      });
    },
    [studySetId, count]
  );

  function startGame() {
    const chosen = shuffle(terms).slice(0, count);
    const newTiles: Tile[] = shuffle([
      ...chosen.map((t) => ({ key: `term-${t.id}`, termId: t.id, text: t.term, kind: "term" as const })),
      ...chosen.map((t) => ({ key: `def-${t.id}`, termId: t.id, text: t.matchText || shortenDefinition(t.definition), kind: "definition" as const })),
    ]);
    setTiles(newTiles);
    setMatched(new Set());
    setSelected(null);
    setStreak(0);
    setStartedAt(Date.now());
    setElapsedMs(0);
    setPlaying(true);
  }

  const handleTileClick = useCallback(
    (tile: Tile) => {
      if (matched.has(tile.termId) || wrongPair) return;
      if (!selected) {
        setSelected(tile);
        return;
      }
      if (selected.key === tile.key) {
        setSelected(null);
        return;
      }
      if (selected.termId === tile.termId && selected.kind !== tile.kind) {
        const nextMatched = new Set(matched).add(tile.termId);
        setMatched(nextMatched);
        setSelected(null);
        setStreak((s) => s + 1);
        if (nextMatched.size === tiles.length / 2) {
          finishGame(Date.now() - startedAt);
        }
      } else {
        setWrongPair([selected.key, tile.key]);
        setStreak(0);
        setTimeout(() => setWrongPair(null), 450);
        setSelected(null);
      }
    },
    [matched, wrongPair, selected, tiles.length, startedAt, finishGame]
  );

  if (!playing && tiles.length === 0) {
    return (
      <div className="mx-auto max-w-md space-y-5 p-6 text-center">
        <Trophy className="mx-auto size-8 text-primary" />
        <h2 className="font-display text-xl font-semibold">Match</h2>
        <p className="text-sm text-muted-foreground">Pair every term with its definition as fast as you can.</p>
        <Select value={pairCount} onValueChange={setPairCount}>
          <SelectTrigger className="mx-auto w-40"><SelectValue /></SelectTrigger>
          <SelectContent>
            {terms.length >= 5 && <SelectItem value="5">5 pairs</SelectItem>}
            {terms.length >= 10 && <SelectItem value="10">10 pairs</SelectItem>}
            {terms.length >= 15 && <SelectItem value="15">15 pairs</SelectItem>}
            <SelectItem value="full">Full set ({terms.length})</SelectItem>
          </SelectContent>
        </Select>
        {best !== null && <p className="text-xs text-muted-foreground">Your best: {(best / 1000).toFixed(1)}s</p>}
        <Button onClick={startGame}>Start</Button>
      </div>
    );
  }

  if (complete) {
    return (
      <div className="mx-auto max-w-md space-y-4 p-6 text-center">
        <Trophy className="mx-auto size-10 text-amber-500" />
        <h2 className="font-display text-xl font-semibold">Nice work!</h2>
        <p className="text-3xl font-bold tabular-nums">{(elapsedMs / 1000).toFixed(1)}s</p>
        {best !== null && <p className="text-sm text-muted-foreground">Best: {(best / 1000).toFixed(1)}s</p>}
        <Button onClick={() => setTiles([])} className="gap-1.5">
          <RotateCcw className="size-3.5" /> Play again
        </Button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-4 p-6">
      <div className="flex items-center justify-between text-sm">
        <span className="flex items-center gap-1.5 font-medium">
          <Timer className="size-4" /> {(elapsedMs / 1000).toFixed(1)}s
        </span>
        <span className="text-muted-foreground">Streak: {streak}</span>
      </div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {tiles.map((tile) => {
          const isMatched = matched.has(tile.termId);
          const isSelected = selected?.key === tile.key;
          const isWrong = wrongPair?.includes(tile.key);
          return (
            <button
              key={tile.key}
              disabled={isMatched}
              onClick={() => handleTileClick(tile)}
              className={cn(
                "min-h-20 rounded-xl border p-3 text-left text-xs font-medium transition-[color,background-color,border-color,opacity,transform]",
                isMatched && "pointer-events-none scale-95 border-emerald-300 bg-emerald-500/10 text-emerald-600 opacity-40",
                isSelected && "border-primary bg-primary/10",
                isWrong && "animate-shake border-rose-400 bg-rose-500/10 text-rose-600",
                !isMatched && !isSelected && !isWrong && "border-border bg-card hover:border-primary/40"
              )}
            >
              {tile.text}
            </button>
          );
        })}
      </div>
    </div>
  );
}
