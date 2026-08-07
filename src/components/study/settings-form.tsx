"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Card } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useTheme } from "next-themes";
import { updateUserSettings } from "@/server/settings";
import { useColorTheme, COLOR_THEMES } from "@/components/color-theme-provider";
import { Check } from "lucide-react";

export type UserSettings = {
  soundEnabled: boolean;
  animationsEnabled: boolean;
  defaultStudyMode: string;
  defaultTestLength: number;
  defaultDifficulty: string;
};

export function SettingsForm({ initial }: { initial: UserSettings }) {
  const { theme, setTheme } = useTheme();
  const { colorTheme, setColorTheme } = useColorTheme();
  const [settings, setSettings] = useState(initial);
  const [, startTransition] = useTransition();

  function update<K extends keyof UserSettings>(key: K, value: UserSettings[K]) {
    setSettings((prev) => ({ ...prev, [key]: value }));
    startTransition(async () => {
      await updateUserSettings({ [key]: value });
      toast.success("Settings saved");
    });
  }

  return (
    <div className="space-y-6">
      <Card className="space-y-4 rounded-2xl p-5">
        <h2 className="font-display font-semibold">Appearance</h2>
        <Row label="Theme" description="Light, dark, or match your system.">
          <Select value={theme ?? "system"} onValueChange={setTheme}>
            <SelectTrigger className="w-36"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="light">Light</SelectItem>
              <SelectItem value="dark">Dark</SelectItem>
              <SelectItem value="system">System</SelectItem>
            </SelectContent>
          </Select>
        </Row>
        <div>
          <Label className="text-sm">Color theme</Label>
          <p className="mb-3 text-xs text-muted-foreground">Pick a palette. Works with light, dark, and system mode.</p>
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
            {COLOR_THEMES.map((t) => {
              const active = colorTheme === t.value;
              return (
                <button
                  key={t.value}
                  onClick={() => setColorTheme(t.value)}
                  title={t.label}
                  className={`flex flex-col items-center gap-1.5 rounded-xl border p-2 transition-colors ${
                    active ? "border-primary bg-primary/5" : "border-border hover:border-primary/40"
                  }`}
                >
                  <span className="relative flex size-8 items-center justify-center overflow-hidden rounded-full border border-border/50">
                    <span className="absolute inset-0" style={{ background: t.swatch[0] }} />
                    <span className="absolute inset-y-0 right-0 w-1/2" style={{ background: t.swatch[1] }} />
                    {active && <Check className="relative z-10 size-3.5 text-white drop-shadow" />}
                  </span>
                  <span className="text-[11px] text-muted-foreground">{t.label}</span>
                </button>
              );
            })}
          </div>
        </div>
        <Row label="Animations" description="Card flips, transitions, and confetti.">
          <Switch checked={settings.animationsEnabled} onCheckedChange={(v) => update("animationsEnabled", v)} />
        </Row>
        <Row label="Sound effects" description="Subtle sounds for correct/incorrect answers.">
          <Switch checked={settings.soundEnabled} onCheckedChange={(v) => update("soundEnabled", v)} />
        </Row>
      </Card>

      <Card className="space-y-4 rounded-2xl p-5">
        <h2 className="font-display font-semibold">Study defaults</h2>
        <Row label="Default study mode" description="Where 'Continue Studying' takes you.">
          <Select value={settings.defaultStudyMode} onValueChange={(v) => update("defaultStudyMode", v)}>
            <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="flashcards">Flashcards</SelectItem>
              <SelectItem value="learn">Learn</SelectItem>
              <SelectItem value="test">Test</SelectItem>
            </SelectContent>
          </Select>
        </Row>
        <Row label="Default test length" description="Pre-selected question count for new tests.">
          <Select value={String(settings.defaultTestLength)} onValueChange={(v) => update("defaultTestLength", Number(v))}>
            <SelectTrigger className="w-28"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="10">10</SelectItem>
              <SelectItem value="20">20</SelectItem>
              <SelectItem value="30">30</SelectItem>
              <SelectItem value="50">50</SelectItem>
            </SelectContent>
          </Select>
        </Row>
        <Row label="Question difficulty" description="Default difficulty for generated tests.">
          <Select value={settings.defaultDifficulty} onValueChange={(v) => update("defaultDifficulty", v)}>
            <SelectTrigger className="w-32"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="easy">Easy</SelectItem>
              <SelectItem value="medium">Medium</SelectItem>
              <SelectItem value="hard">Hard</SelectItem>
              <SelectItem value="mixed">Mixed</SelectItem>
            </SelectContent>
          </Select>
        </Row>
      </Card>

      <Card className="space-y-2 rounded-2xl p-5">
        <h2 className="font-display font-semibold">Keyboard shortcuts</h2>
        <div className="grid grid-cols-2 gap-x-6 gap-y-1.5 text-sm text-muted-foreground">
          <span>Flip flashcard</span><span>Space</span>
          <span>Previous / Next card</span><span>← / →</span>
          <span>Don&apos;t know / Unsure / Know</span><span>1 / 2 / 3</span>
          <span>Command palette</span><span>⌘K</span>
        </div>
      </Card>
    </div>
  );
}

function Row({ label, description, children }: { label: string; description: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <div>
        <Label className="text-sm">{label}</Label>
        <p className="text-xs text-muted-foreground">{description}</p>
      </div>
      {children}
    </div>
  );
}
