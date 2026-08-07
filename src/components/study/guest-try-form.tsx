"use client";

import { useState } from "react";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Loader2, Sparkles } from "lucide-react";
import { GuestFlashcards } from "./guest-flashcards";
import { wordCount } from "@/lib/parsing";
import { toast } from "sonner";

type Result = { title: string; terms: { term: string; definition: string; example: string | null }[] };

export function GuestTryForm() {
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<Result | null>(null);

  async function handleGenerate() {
    if (wordCount(text) < 20) {
      toast.error("Paste at least a few sentences of study material.");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/guest/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error ?? "Generation failed");
        return;
      }
      setResult(data);
    } catch {
      toast.error("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  if (result) {
    return <GuestFlashcards title={result.title} terms={result.terms} />;
  }

  return (
    <div className="mx-auto max-w-xl space-y-4 p-6">
      <Textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Paste a paragraph or two of study material to try Mindloop…"
        className="min-h-56"
      />
      <Button onClick={handleGenerate} disabled={loading} className="w-full gap-2">
        {loading ? <Loader2 className="size-4 animate-spin" /> : <Sparkles className="size-4" />}
        {loading ? "Generating…" : "Generate a temporary study set"}
      </Button>
    </div>
  );
}
