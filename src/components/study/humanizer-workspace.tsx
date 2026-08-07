"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Wand2, Copy, Check, Loader2, ArrowRight } from "lucide-react";
import { humanizeText } from "@/server/humanizer";
import { wordCount } from "@/lib/parsing";

const TONES = [
  { value: "natural", label: "Natural" },
  { value: "casual", label: "Casual" },
  { value: "professional", label: "Professional" },
  { value: "academic", label: "Academic" },
];

export function HumanizerWorkspace() {
  const [input, setInput] = useState("");
  const [tone, setTone] = useState("natural");
  const [output, setOutput] = useState("");
  const [copied, setCopied] = useState(false);
  const [pending, startTransition] = useTransition();

  function handleHumanize() {
    if (wordCount(input) < 3) {
      toast.error("Paste a bit more text first.");
      return;
    }
    startTransition(async () => {
      try {
        const result = await humanizeText({ text: input, tone });
        setOutput(result);
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "Couldn't humanize that text. Try again.");
      }
    });
  }

  async function handleCopy() {
    await navigator.clipboard.writeText(output);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1.5">
          <Label className="text-xs text-muted-foreground">Tone</Label>
          <Select value={tone} onValueChange={setTone}>
            <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
            <SelectContent>
              {TONES.map((t) => (
                <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <Button onClick={handleHumanize} disabled={pending} className="gap-2">
          {pending ? <Loader2 className="size-4 animate-spin" /> : <Wand2 className="size-4" />}
          {pending ? "Humanizing…" : "Humanize"}
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-start">
        <Card className="gap-2 rounded-2xl p-4">
          <div className="flex items-center justify-between">
            <Label className="text-xs text-muted-foreground">Original</Label>
            <span className="text-xs text-muted-foreground">{wordCount(input)} words</span>
          </div>
          <Textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Paste text here — an essay draft, an AI-generated paragraph, anything that reads a bit stiff…"
            className="min-h-72 resize-y"
          />
        </Card>

        <Card className="gap-2 rounded-2xl p-4">
          <div className="flex items-center justify-between">
            <Label className="text-xs text-muted-foreground">Humanized</Label>
            <div className="flex items-center gap-2">
              {output && <span className="text-xs text-muted-foreground">{wordCount(output)} words</span>}
              {output && (
                <Button variant="ghost" size="sm" className="h-6 gap-1 px-2 text-xs" onClick={handleCopy}>
                  {copied ? <Check className="size-3" /> : <Copy className="size-3" />}
                  {copied ? "Copied" : "Copy"}
                </Button>
              )}
            </div>
          </div>
          {output ? (
            <div className="min-h-72 whitespace-pre-wrap rounded-md border border-border bg-muted/30 p-3 text-sm">{output}</div>
          ) : (
            <div className="flex min-h-72 flex-col items-center justify-center gap-2 rounded-md border border-dashed border-border text-center text-sm text-muted-foreground">
              <ArrowRight className="size-4" />
              Your rewritten text will show up here
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
