"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ThinkingOrb, type OrbState } from "thinking-orbs";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { GenerationSettingsFields, DEFAULT_GENERATION_SETTINGS, type GenerationSettingsState } from "./generation-settings-fields";
import { DocumentDropzone } from "./document-dropzone";
import {
  createStudySetFromDocument,
  createPendingStudySet,
  runGenerationPipelineAction,
  getStudySetPhase,
  type GenerationPhase,
} from "@/server/study-sets";
import { createPastedDocument } from "@/server/documents";
import { Loader2, Sparkles, FileText } from "lucide-react";
import { wordCount, estimatedStudyMinutes } from "@/lib/parsing";

type Subject = { id: string; name: string; units: { id: string; name: string }[] };

const PHASE_TO_ORB_STATE: Record<GenerationPhase, OrbState> = {
  extract: "searching",
  dedupe: "connecting",
  quality_check: "solving",
  embed: "weaving",
};

const PHASE_LABEL: Record<GenerationPhase, string> = {
  extract: "Reading your material…",
  dedupe: "Removing duplicate cards…",
  quality_check: "Checking card quality…",
  embed: "Indexing for the tutor…",
};

export function NewStudySetForm({ subjects, defaultTab = "paste" }: { subjects: Subject[]; defaultTab?: string }) {
  const [tab, setTab] = useState(defaultTab);
  const [text, setText] = useState("");
  const [title, setTitle] = useState("");
  const [subjectId, setSubjectId] = useState<string>("none");
  const [settings, setSettings] = useState<GenerationSettingsState>(DEFAULT_GENERATION_SETTINGS);
  const [uploadedDoc, setUploadedDoc] = useState<{ id: string; title: string; wordCount: number } | null>(null);
  const [unitId, setUnitId] = useState<string>("none");
  const [pending, startTransition] = useTransition();
  const [phase, setPhase] = useState<GenerationPhase | null>(null);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const router = useRouter();

  const words = useMemo(() => wordCount(text), [text]);
  const minutes = estimatedStudyMinutes(words);
  const selectedUnits = subjects.find((s) => s.id === subjectId)?.units ?? [];

  function stopPhasePolling() {
    if (pollRef.current) clearInterval(pollRef.current);
    pollRef.current = null;
    setPhase(null);
  }

  // Safety net if the component unmounts (e.g. tab switch) mid-generation —
  // the pipeline itself keeps running server-side regardless.
  useEffect(() => () => stopPhasePolling(), []);

  // Real phase polling for the flagship "watch the actual pipeline run"
  // story — extract -> dedupe -> quality_check -> embed. createPendingStudySet
  // returns the set's id immediately (a fast insert, no AI call), so polling
  // can start before the slow pipeline call is even made.
  function handleGenerateFromPaste() {
    if (words < 20) {
      toast.error("Paste at least a few sentences of study material first.");
      return;
    }
    startTransition(async () => {
      try {
        const doc = await createPastedDocument({ text, title });
        const { id: setId, settings: mergedSettings } = await createPendingStudySet({
          title: title || undefined,
          subjectId: subjectId === "none" ? undefined : subjectId,
          unitId: unitId === "none" ? undefined : unitId,
          sourceDocumentId: doc.id,
          settings: {
            ...settings,
            cardCount: settings.cardCount === "ai_decide" ? "ai_decide" : Number(settings.cardCount),
          },
        });

        pollRef.current = setInterval(async () => {
          const p = await getStudySetPhase(setId);
          setPhase(p);
        }, 900);

        await runGenerationPipelineAction(setId, text, mergedSettings, title || undefined);
        router.push(`/sets/${setId}`);
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "Generation failed. Please try again.");
      } finally {
        stopPhasePolling();
      }
    });
  }

  function handleGenerateFromDoc() {
    if (!uploadedDoc) return;
    startTransition(async () => {
      try {
        await createStudySetFromDocument({
          sourceDocumentId: uploadedDoc.id,
          subjectId: subjectId === "none" ? undefined : subjectId,
          settings: {
            ...settings,
            cardCount: settings.cardCount === "ai_decide" ? "ai_decide" : Number(settings.cardCount),
          },
        });
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "Generation failed");
      }
    });
  }

  function handleGenerateSummaryFromPaste() {
    if (words < 20) {
      toast.error("Paste at least a few sentences first.");
      return;
    }
    startTransition(async () => {
      try {
        const doc = await createPastedDocument({ text, title });
        router.push(`/documents/${doc.id}/summary`);
      } catch {
        toast.error("Couldn't save your notes. Try again.");
      }
    });
  }

  return (
    <Tabs value={tab} onValueChange={setTab} className="w-full">
      <TabsList>
        <TabsTrigger value="paste">Paste Text</TabsTrigger>
        <TabsTrigger value="upload">Upload Document</TabsTrigger>
      </TabsList>

      <TabsContent value="paste" className="space-y-4 pt-4">
        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="title">Title (optional)</Label>
            <Input id="title" placeholder="e.g. ECON 140 — Instrumental Variables" value={title} onChange={(e) => setTitle(e.target.value)} />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label htmlFor="text">Study material</Label>
              <span className="text-xs text-muted-foreground">
                {words.toLocaleString()} words · ~{minutes} min read
              </span>
            </div>
            <Textarea
              id="text"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Paste your lecture notes, study guide, or AI-generated summary here…"
              className="min-h-64 font-mono text-sm"
            />
          </div>

          {subjects.length > 0 && (
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs text-muted-foreground">Subject</Label>
                <Select value={subjectId} onValueChange={(v) => { setSubjectId(v); setUnitId("none"); }}>
                  <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">No subject</SelectItem>
                    {subjects.map((s) => (
                      <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              {selectedUnits.length > 0 && (
                <div className="space-y-1.5">
                  <Label className="text-xs text-muted-foreground">Unit</Label>
                  <Select value={unitId} onValueChange={setUnitId}>
                    <SelectTrigger className="w-full"><SelectValue placeholder="No unit" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">No unit</SelectItem>
                      {selectedUnits.map((u) => (
                        <SelectItem key={u.id} value={u.id}>{u.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
            </div>
          )}

          <GenerationSettingsFields value={settings} onChange={setSettings} includeHiddenInputs={false} />

          <div className="flex flex-col gap-2 pt-2 sm:flex-row">
            <Button type="button" disabled={words < 20 || pending} onClick={handleGenerateFromPaste} className="gap-2">
              {pending ? (
                <ThinkingOrb
                  state={phase ? PHASE_TO_ORB_STATE[phase] : "working"}
                  size={20}
                  aria-label={phase ? PHASE_LABEL[phase] : "Generating study set"}
                />
              ) : (
                <Sparkles className="size-4" />
              )}
              {pending ? (phase ? PHASE_LABEL[phase] : "Starting…") : "Generate Study Set"}
            </Button>
            <Button type="button" variant="outline" disabled={words < 20 || pending} onClick={handleGenerateSummaryFromPaste} className="gap-2">
              {pending ? <Loader2 className="size-4 animate-spin" /> : <FileText className="size-4" />}
              Summarize First Instead
            </Button>
          </div>
        </div>
      </TabsContent>

      <TabsContent value="upload" className="space-y-4 pt-4">
        <DocumentDropzone onUploaded={(doc) => setUploadedDoc(doc)} />

        {uploadedDoc && (
          <div className="space-y-4 rounded-2xl border border-border bg-card p-4">
            <p className="text-sm">
              <span className="font-medium">{uploadedDoc.title}</span>
              <span className="text-muted-foreground"> · {uploadedDoc.wordCount.toLocaleString()} words ready</span>
            </p>
            <GenerationSettingsFields value={settings} onChange={setSettings} includeHiddenInputs={false} />
            <div className="flex flex-col gap-2 sm:flex-row">
              <Button onClick={handleGenerateFromDoc} disabled={pending} className="gap-2">
                {pending ? <ThinkingOrb state="working" size={20} aria-label="Generating study set" /> : <Sparkles className="size-4" />}
                Generate Study Set
              </Button>
              <Button variant="outline" disabled={pending} onClick={() => router.push(`/documents/${uploadedDoc.id}/summary`)} className="gap-2">
                <FileText className="size-4" /> Generate Summary Instead
              </Button>
            </div>
          </div>
        )}
      </TabsContent>
    </Tabs>
  );
}
