"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { AlertTriangle, RefreshCw } from "lucide-react";
import { ThinkingOrb } from "thinking-orbs";
import { retryStudySetGeneration } from "@/server/study-sets";

export function RetryGenerationBanner({ studySetId, lastError }: { studySetId: string; lastError: string | null }) {
  const [pending, startTransition] = useTransition();

  function handleRetry() {
    startTransition(async () => {
      try {
        await retryStudySetGeneration(studySetId);
        toast.success("Study set generated");
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "Retry failed");
      }
    });
  }

  return (
    <div className="flex items-start gap-3 rounded-2xl border border-destructive/30 bg-destructive/5 p-4">
      <AlertTriangle className="mt-0.5 size-4 shrink-0 text-destructive" />
      <div className="flex-1">
        <p className="text-sm font-medium">Generation failed</p>
        <p className="mt-0.5 text-xs text-muted-foreground">{lastError ?? "Something went wrong generating this study set."}</p>
      </div>
      <Button size="sm" variant="outline" onClick={handleRetry} disabled={pending} className="shrink-0 gap-1.5">
        {pending ? <ThinkingOrb state="working" size={20} aria-label="Retrying generation" /> : <RefreshCw className="size-3.5" />}
        Retry
      </Button>
    </div>
  );
}
