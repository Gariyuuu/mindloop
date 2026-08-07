"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Star, Pencil, Trash2, RefreshCw, Plus, Quote } from "lucide-react";
import { updateTerm, deleteTerm, addTerm, regenerateTermExample, regenerateTermDefinition } from "@/server/study-sets";
import { FormattedText } from "./formatted-text";

export type EditableTerm = {
  id: string;
  term: string;
  definition: string;
  example: string | null;
  topic: string | null;
  difficulty: string;
  importance: number;
  isStarred: boolean;
  sourceExcerpt: string | null;
};

const DIFFICULTY_COLOR: Record<string, string> = {
  easy: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
  medium: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
  hard: "bg-rose-500/10 text-rose-600 dark:text-rose-400",
};

export function TermEditorList({ studySetId, initialTerms }: { studySetId: string; initialTerms: EditableTerm[] }) {
  const [terms, setTerms] = useState(initialTerms);
  const [editing, setEditing] = useState<EditableTerm | null>(null);
  const [adding, setAdding] = useState(false);
  const [pending, startTransition] = useTransition();
  const [regenerating, setRegenerating] = useState<string | null>(null);

  function handleSave(patch: Partial<EditableTerm>) {
    if (!editing) return;
    const id = editing.id;
    setTerms((prev) => prev.map((t) => (t.id === id ? { ...t, ...patch } : t)));
    setEditing(null);
    startTransition(async () => {
      await updateTerm(id, patch);
    });
  }

  function handleDelete(id: string) {
    setTerms((prev) => prev.filter((t) => t.id !== id));
    startTransition(async () => {
      await deleteTerm(id);
    });
  }

  function handleToggleStar(t: EditableTerm) {
    setTerms((prev) => prev.map((x) => (x.id === t.id ? { ...x, isStarred: !x.isStarred } : x)));
    startTransition(async () => {
      await updateTerm(t.id, { isStarred: !t.isStarred });
    });
  }

  async function handleRegenerateExample(id: string) {
    setRegenerating(id);
    try {
      const example = await regenerateTermExample(id);
      setTerms((prev) => prev.map((t) => (t.id === id ? { ...t, example } : t)));
    } catch {
      toast.error("Couldn't regenerate example");
    } finally {
      setRegenerating(null);
    }
  }

  async function handleRegenerateDefinition(id: string) {
    setRegenerating(id);
    try {
      const definition = await regenerateTermDefinition(id);
      setTerms((prev) => prev.map((t) => (t.id === id ? { ...t, definition } : t)));
    } catch {
      toast.error("Couldn't regenerate definition");
    } finally {
      setRegenerating(null);
    }
  }

  function handleAdd(input: { term: string; definition: string; example: string }) {
    setAdding(false);
    startTransition(async () => {
      const row = await addTerm(studySetId, input);
      if (row) {
        setTerms((prev) => [
          ...prev,
          { id: row.id, term: row.term, definition: row.definition, example: row.example, topic: row.topic, difficulty: row.difficulty, importance: row.importance, isStarred: row.isStarred, sourceExcerpt: row.sourceExcerpt },
        ]);
      }
    });
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">{terms.length} terms</p>
        <Button size="sm" variant="outline" onClick={() => setAdding(true)} className="gap-1.5">
          <Plus className="size-3.5" /> Add term
        </Button>
      </div>

      <div className="space-y-2">
        {terms.map((t) => (
          <Card key={t.id} className="rounded-2xl p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-medium">{t.term}</p>
                  {t.topic && <Badge variant="secondary" className="text-[10px]">{t.topic}</Badge>}
                  <Badge className={`text-[10px] ${DIFFICULTY_COLOR[t.difficulty] ?? ""}`} variant="secondary">
                    {t.difficulty}
                  </Badge>
                </div>
                <FormattedText className="mt-1 text-sm text-muted-foreground [&_p]:text-sm [&_p]:text-muted-foreground">{t.definition}</FormattedText>
                {t.example && (
                  <div className="mt-1.5 flex items-start gap-1.5 text-sm text-foreground/80">
                    <Quote className="mt-0.5 size-3 shrink-0 text-primary" />
                    <FormattedText className="italic [&_p]:italic">{t.example}</FormattedText>
                  </div>
                )}
              </div>
              <div className="flex shrink-0 items-center gap-0.5">
                <Button variant="ghost" size="icon" className="size-8" onClick={() => handleToggleStar(t)}>
                  <Star className={t.isStarred ? "size-4 fill-amber-400 text-amber-400" : "size-4"} />
                </Button>
                <Button variant="ghost" size="icon" className="size-8" onClick={() => setEditing(t)}>
                  <Pencil className="size-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="size-8"
                  disabled={regenerating === t.id}
                  onClick={() => handleRegenerateExample(t.id)}
                  title="Regenerate example"
                >
                  <RefreshCw className={`size-4 ${regenerating === t.id ? "animate-spin" : ""}`} />
                </Button>
                <Button variant="ghost" size="icon" className="size-8 text-destructive" onClick={() => handleDelete(t.id)}>
                  <Trash2 className="size-4" />
                </Button>
              </div>
            </div>
          </Card>
        ))}
      </div>

      {editing && (
        <TermEditDialog
          term={editing}
          onClose={() => setEditing(null)}
          onSave={handleSave}
          onRegenerateDefinition={() => handleRegenerateDefinition(editing.id)}
          pending={pending}
        />
      )}

      {adding && <TermAddDialog onClose={() => setAdding(false)} onAdd={handleAdd} />}
    </div>
  );
}

function TermEditDialog({
  term,
  onClose,
  onSave,
  onRegenerateDefinition,
  pending,
}: {
  term: EditableTerm;
  onClose: () => void;
  onSave: (patch: Partial<EditableTerm>) => void;
  onRegenerateDefinition: () => void;
  pending: boolean;
}) {
  const [form, setForm] = useState({ term: term.term, definition: term.definition, example: term.example ?? "" });

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Edit card</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <Input value={form.term} onChange={(e) => setForm({ ...form, term: e.target.value })} placeholder="Term" />
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-xs text-muted-foreground">Definition</span>
              <Button type="button" size="sm" variant="ghost" className="h-6 gap-1 text-xs" onClick={onRegenerateDefinition} disabled={pending}>
                <RefreshCw className="size-3" /> Regenerate
              </Button>
            </div>
            <Textarea value={form.definition} onChange={(e) => setForm({ ...form, definition: e.target.value })} className="min-h-20" />
          </div>
          <div className="space-y-1.5">
            <span className="text-xs text-muted-foreground">Example</span>
            <Textarea value={form.example} onChange={(e) => setForm({ ...form, example: e.target.value })} className="min-h-16" />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={() => onSave({ term: form.term, definition: form.definition, example: form.example || null })}>Save</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function TermAddDialog({ onClose, onAdd }: { onClose: () => void; onAdd: (input: { term: string; definition: string; example: string }) => void }) {
  const [form, setForm] = useState({ term: "", definition: "", example: "" });

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add a term</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <Input value={form.term} onChange={(e) => setForm({ ...form, term: e.target.value })} placeholder="Term" />
          <Textarea value={form.definition} onChange={(e) => setForm({ ...form, definition: e.target.value })} placeholder="Definition" className="min-h-20" />
          <Textarea value={form.example} onChange={(e) => setForm({ ...form, example: e.target.value })} placeholder="Example (optional)" className="min-h-16" />
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button disabled={!form.term || !form.definition} onClick={() => onAdd(form)}>Add term</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
