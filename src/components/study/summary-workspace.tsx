"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { FormattedText } from "./formatted-text";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Sparkles, Layers, ListChecks, Loader2, Pencil, Save, MessageCircle } from "lucide-react";
import { generateSummary, updateSummaryContent } from "@/server/summaries";
import { createStudySetFromSummary } from "@/server/study-sets";

const STYLES: { id: string; label: string; desc: string }[] = [
  { id: "quick", label: "Quick Summary", desc: "Very concise overview." },
  { id: "standard", label: "Standard Summary", desc: "Organized explanation of the full material." },
  { id: "detailed", label: "Detailed Study Guide", desc: "Deep guide preserving important details." },
  { id: "cram", label: "Exam Cram", desc: "Only the highest-priority testable material." },
  { id: "sections", label: "Section-by-Section", desc: "Mirrors the source's own structure." },
  { id: "simple", label: "Explain Simply", desc: "Rewrites difficult content in easier language." },
];

type SummaryRow = { id: string; style: string; content: string } | null;

export function SummaryWorkspace({ documentId, initialSummary }: { documentId: string; initialSummary: SummaryRow }) {
  const [summary, setSummary] = useState(initialSummary);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(initialSummary?.content ?? "");
  const [loadingStyle, setLoadingStyle] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  async function handleGenerate(style: string) {
    setLoadingStyle(style);
    try {
      const row = await generateSummary(documentId, style as never);
      setSummary(row);
      setDraft(row.content);
    } catch {
      toast.error("Couldn't generate that summary. Try again.");
    } finally {
      setLoadingStyle(null);
    }
  }

  function handleSaveEdit() {
    if (!summary) return;
    startTransition(async () => {
      await updateSummaryContent(summary.id, draft);
      setSummary({ ...summary, content: draft });
      setEditing(false);
      toast.success("Summary updated");
    });
  }

  function handleGenerateSet() {
    if (!summary) return;
    startTransition(async () => {
      try {
        await createStudySetFromSummary({ summaryId: summary.id });
      } catch {
        toast.error("Couldn't generate a study set from this summary.");
      }
    });
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {STYLES.map((s) => (
          <Card
            key={s.id}
            onClick={() => !loadingStyle && handleGenerate(s.id)}
            className={`card-hover cursor-pointer gap-1.5 rounded-2xl p-4 ${summary?.style === s.id ? "border-primary" : ""}`}
          >
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium">{s.label}</p>
              {loadingStyle === s.id && <Loader2 className="size-3.5 animate-spin text-primary" />}
            </div>
            <p className="text-xs text-muted-foreground">{s.desc}</p>
          </Card>
        ))}
      </div>

      {summary && (
        <Card className="rounded-2xl p-5">
          <div className="mb-3 flex items-center justify-between">
            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              {STYLES.find((s) => s.id === summary.style)?.label}
            </p>
            {editing ? (
              <Button size="sm" variant="outline" onClick={handleSaveEdit} disabled={pending} className="gap-1.5">
                <Save className="size-3.5" /> Save
              </Button>
            ) : (
              <Button size="sm" variant="ghost" onClick={() => { setDraft(summary.content); setEditing(true); }} className="gap-1.5">
                <Pencil className="size-3.5" /> Edit
              </Button>
            )}
          </div>

          {editing ? (
            <Textarea value={draft} onChange={(e) => setDraft(e.target.value)} className="min-h-80 font-mono text-sm" />
          ) : (
            <FormattedText>{summary.content}</FormattedText>
          )}

          <div className="mt-5 flex flex-wrap gap-2 border-t border-border pt-4">
            <Button size="sm" onClick={handleGenerateSet} disabled={pending} className="gap-1.5">
              <Sparkles className="size-3.5" /> Generate Full Study Set
            </Button>
            <Button size="sm" variant="outline" onClick={handleGenerateSet} disabled={pending} className="gap-1.5">
              <Layers className="size-3.5" /> Generate Flashcards
            </Button>
            <Button size="sm" variant="outline" onClick={handleGenerateSet} disabled={pending} className="gap-1.5">
              <ListChecks className="size-3.5" /> Generate Quiz
            </Button>
            <Button size="sm" variant="outline" onClick={() => router.push(`/tutor?documentId=${documentId}`)} className="gap-1.5">
              <MessageCircle className="size-3.5" /> Ask AI About This
            </Button>
          </div>
        </Card>
      )}
    </div>
  );
}
