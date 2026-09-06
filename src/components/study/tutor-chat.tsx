"use client";

import { useRef, useState } from "react";
import { FormattedText } from "./formatted-text";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Send, Sparkles, Loader2 } from "lucide-react";
import { LogoMark } from "@/components/brand/logo-mark";
import { cn } from "@/lib/utils";

type Message = { role: "user" | "assistant"; content: string };

const QUICK_MODES = [
  { label: "Quiz Me", prompt: "Quiz me on this material, one question at a time." },
  { label: "Explain This", prompt: "Pick the most important concept here and explain it simply." },
  { label: "Socratic Tutor", prompt: "Walk me through this material using the Socratic method — ask me questions instead of just telling me answers." },
  { label: "Exam Prep", prompt: "Help me prepare for an exam on this material. Start with the highest-priority topics." },
  { label: "Rapid Fire", prompt: "Rapid-fire quiz me — short questions, one after another." },
  { label: "Teach Me", prompt: "Teach me this material from the start as if I know nothing about it." },
];

export function TutorChat({ studySetId, documentId, title }: { studySetId?: string; documentId?: string; title: string }) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [allowOutside, setAllowOutside] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  async function send(content: string) {
    if (!content.trim() || streaming) return;
    const next = [...messages, { role: "user" as const, content }];
    setMessages(next);
    setInput("");
    setStreaming(true);
    setMessages((prev) => [...prev, { role: "assistant", content: "" }]);

    try {
      const res = await fetch("/api/tutor/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ studySetId, documentId, messages: next, allowOutsideKnowledge: allowOutside }),
      });
      if (!res.ok || !res.body) throw new Error("Tutor request failed");

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let acc = "";
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        acc += decoder.decode(value, { stream: true });
        setMessages((prev) => {
          const copy = [...prev];
          copy[copy.length - 1] = { role: "assistant", content: acc };
          return copy;
        });
        scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight });
      }
      // The AI SDK commits a 200 status before the model call resolves, so
      // upstream failures (bad API key, no credits, rate limits) surface as a
      // stream that ends with zero bytes rather than a rejected fetch — catch
      // that here so the UI never sits on a permanent loading spinner.
      if (!acc.trim()) {
        setMessages((prev) => {
          const copy = [...prev];
          copy[copy.length - 1] = {
            role: "assistant",
            content: "The AI tutor couldn't respond — the AI provider may be unavailable (check its API key/credits). Please try again.",
          };
          return copy;
        });
      }
    } catch {
      setMessages((prev) => {
        const copy = [...prev];
        copy[copy.length - 1] = { role: "assistant", content: "Sorry, I couldn't reach the tutor. Please try again." };
        return copy;
      });
    } finally {
      setStreaming(false);
    }
  }

  return (
    <div className="mx-auto flex h-[calc(100vh-8.5rem)] max-w-3xl flex-col p-6">
      <div className="mb-3 flex items-center justify-between">
        <div>
          <h1 className="font-display text-lg font-semibold">AI Tutor</h1>
          <p className="text-xs text-muted-foreground">Grounded in: {title}</p>
        </div>
        <div className="flex items-center gap-2">
          <Label htmlFor="outside" className="text-xs text-muted-foreground">Allow outside knowledge</Label>
          <Switch id="outside" checked={allowOutside} onCheckedChange={setAllowOutside} />
        </div>
      </div>

      {messages.length === 0 && (
        <div className="mb-4 flex flex-wrap gap-2">
          {QUICK_MODES.map((m) => (
            <Button key={m.label} size="sm" variant="outline" onClick={() => send(m.prompt)} className="text-xs">
              {m.label}
            </Button>
          ))}
        </div>
      )}

      <div ref={scrollRef} className="flex-1 overflow-y-auto rounded-2xl border border-border bg-card/50">
        <div className="space-y-4 p-4">
          {messages.length === 0 && (
            <div className="flex flex-col items-center justify-center gap-3 py-16 text-center text-sm text-muted-foreground">
              <LogoMark size={28} />
              Ask a question, or pick a mode above to get started.
            </div>
          )}
          {messages.map((m, i) => (
            <div key={i} className={cn("flex", m.role === "user" ? "justify-end" : "justify-start")}>
              <div
                className={cn(
                  "max-w-[85%] rounded-2xl px-4 py-2.5 text-sm",
                  m.role === "user" ? "bg-primary text-primary-foreground" : "bg-muted"
                )}
                // The tutor's answers are the longest prose in the app and were
                // set to 85% of a 3xl column — around 82ch, past the 45-75ch
                // reading band. Capped at the W5 group's --dlg-measure with the
                // group's reading leading. A user's own message is short and
                // keeps the natural bubble width.
                style={
                  m.role === "assistant"
                    ? { maxWidth: "var(--dlg-measure)", lineHeight: "var(--dlg-leading)" }
                    : undefined
                }
              >
                {m.content ? (
                  <FormattedText className="[&_p]:my-1">{m.content}</FormattedText>
                ) : (
                  // The only signal that a reply is generating — a real
                  // progress indicator, exempt from the reduced-motion clamp
                  // by MASTER's own [role="progressbar"] rule.
                  <span role="progressbar" aria-label="Generating a reply" className="flex items-center gap-2 text-muted-foreground">
                    <Loader2 className="size-4 animate-spin" />
                    <span className="text-xs">Thinking…</span>
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          send(input);
        }}
        className="mt-3 flex items-end gap-2"
      >
        <Textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask about this material…"
          className="min-h-11 flex-1 resize-none"
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              send(input);
            }
          }}
        />
        <Button type="submit" disabled={streaming || !input.trim()} size="icon" className="shrink-0">
          {streaming ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />}
        </Button>
      </form>
      <p className="mt-2 flex items-center gap-1 text-center text-xs text-muted-foreground">
        <Sparkles className="size-3" /> Grounded in your material — outside knowledge only when you allow it.
      </p>
    </div>
  );
}
