"use client";

import { useCallback, useState } from "react";
import { toast } from "sonner";
import { UploadCloud, FileText, CheckCircle2, XCircle, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

type Stage = "idle" | "reading" | "extracting" | "ready" | "failed";

const STAGE_LABEL: Record<Stage, string> = {
  idle: "",
  reading: "Reading document…",
  extracting: "Identifying sections…",
  ready: "Ready",
  failed: "Failed",
};

export function DocumentDropzone({
  onUploaded,
}: {
  onUploaded: (doc: { id: string; title: string; wordCount: number }) => void;
}) {
  const [stage, setStage] = useState<Stage>("idle");
  const [fileName, setFileName] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const upload = useCallback(async (file: File) => {
    setFileName(file.name);
    setError(null);
    setStage("reading");
    const formData = new FormData();
    formData.append("file", file);

    try {
      setTimeout(() => setStage((s) => (s === "reading" ? "extracting" : s)), 500);
      const res = await fetch("/api/documents/upload", { method: "POST", body: formData });
      const data = await res.json();
      if (!res.ok) {
        setStage("failed");
        setError(data.error ?? "Upload failed");
        toast.error(data.error ?? "Upload failed");
        return;
      }
      setStage("ready");
      onUploaded({ id: data.document.id, title: data.document.title, wordCount: data.document.wordCount });
    } catch {
      setStage("failed");
      setError("Network error while uploading. Please try again.");
    }
  }, [onUploaded]);

  return (
    <div
      onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
      onDragLeave={() => setDragOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragOver(false);
        const file = e.dataTransfer.files?.[0];
        if (file) upload(file);
      }}
      className={cn(
        "flex flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed border-border p-10 text-center transition-colors",
        dragOver && "border-primary bg-primary/5"
      )}
    >
      {stage === "idle" && (
        <>
          <UploadCloud className="size-8 text-muted-foreground" />
          <p className="text-sm font-medium">Drag & drop a file, or</p>
          <label className="cursor-pointer text-sm text-primary underline-offset-4 hover:underline">
            browse your files
            <input
              type="file"
              accept=".pdf,.txt,.md,.markdown,.docx"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) upload(file);
              }}
            />
          </label>
          <p className="text-xs text-muted-foreground">PDF, DOCX, TXT, or Markdown · up to 20MB</p>
        </>
      )}

      {(stage === "reading" || stage === "extracting") && (
        <>
          <Loader2 className="size-8 animate-spin text-primary" />
          <p className="text-sm font-medium">{fileName}</p>
          <p className="text-xs text-muted-foreground">{STAGE_LABEL[stage]}</p>
        </>
      )}

      {stage === "ready" && (
        <>
          <CheckCircle2 className="size-8 text-emerald-500" />
          <p className="text-sm font-medium">{fileName}</p>
          <p className="text-xs text-muted-foreground">Parsed successfully</p>
        </>
      )}

      {stage === "failed" && (
        <>
          <XCircle className="size-8 text-destructive" />
          <p className="text-sm font-medium">{fileName}</p>
          <p className="text-xs text-destructive">{error}</p>
          <label className="cursor-pointer text-sm text-primary underline-offset-4 hover:underline">
            Try another file
            <input
              type="file"
              accept=".pdf,.txt,.md,.markdown,.docx"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) upload(file);
              }}
            />
          </label>
        </>
      )}

      {fileName && stage !== "idle" && (
        <div className="mt-1 flex items-center gap-1.5 text-[11px] text-muted-foreground">
          <FileText className="size-3" /> {fileName}
        </div>
      )}
    </div>
  );
}
