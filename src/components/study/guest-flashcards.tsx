"use client";

import { useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight, Quote, Sparkles } from "lucide-react";

type GuestTerm = { term: string; definition: string; example: string | null };

export function GuestFlashcards({ title, terms }: { title: string; terms: GuestTerm[] }) {
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const current = terms[index];

  return (
    <div className="mx-auto max-w-xl space-y-5 p-6">
      <div className="text-center">
        <h2 className="font-display text-lg font-semibold">{title}</h2>
        <p className="text-xs text-muted-foreground">{index + 1} / {terms.length} · guest mode, not saved</p>
      </div>

      <div
        onClick={() => setFlipped((f) => !f)}
        className="flex min-h-64 cursor-pointer flex-col items-center justify-center gap-3 rounded-3xl border border-border bg-card p-8 text-center shadow-sm"
      >
        {!flipped ? (
          <p className="font-display text-2xl font-semibold">{current.term}</p>
        ) : (
          <>
            <p className="font-medium">{current.definition}</p>
            {current.example && (
              <p className="flex items-start gap-1.5 text-sm text-muted-foreground">
                <Quote className="mt-0.5 size-3 shrink-0" />
                <span className="italic">{current.example}</span>
              </p>
            )}
          </>
        )}
        <p className="text-xs text-muted-foreground">Click to flip</p>
      </div>

      <div className="flex items-center justify-between">
        <Button variant="outline" size="icon" onClick={() => { setFlipped(false); setIndex((i) => Math.max(0, i - 1)); }} disabled={index === 0}>
          <ChevronLeft className="size-4" />
        </Button>
        <Button variant="outline" size="icon" onClick={() => { setFlipped(false); setIndex((i) => Math.min(terms.length - 1, i + 1)); }} disabled={index >= terms.length - 1}>
          <ChevronRight className="size-4" />
        </Button>
      </div>

      <div className="rounded-2xl border border-dashed border-primary/40 bg-primary/5 p-4 text-center">
        <p className="text-sm font-medium">Like what you see?</p>
        <p className="mt-1 text-xs text-muted-foreground">Sign up to save this set, track mastery, and unlock Learn, Test, Match, Blast, and the AI Tutor.</p>
        <Button asChild size="sm" className="mt-3 gap-1.5">
          <Link href="/sign-up"><Sparkles className="size-3.5" /> Create free account</Link>
        </Button>
      </div>
    </div>
  );
}
