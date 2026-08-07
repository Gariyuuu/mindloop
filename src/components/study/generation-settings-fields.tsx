"use client";

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";

export type GenerationSettingsState = {
  depth: "quick" | "normal" | "detailed" | "comprehensive";
  priority: "everything" | "most_testable" | "definitions" | "conceptual" | "formulas" | "dates_facts";
  cardCount: "ai_decide" | "20" | "50" | "100";
  difficulty: "basic" | "college" | "advanced";
};

export const DEFAULT_GENERATION_SETTINGS: GenerationSettingsState = {
  depth: "normal",
  priority: "most_testable",
  cardCount: "ai_decide",
  difficulty: "college",
};

export function GenerationSettingsFields({
  value,
  onChange,
  includeHiddenInputs = true,
}: {
  value: GenerationSettingsState;
  onChange: (next: GenerationSettingsState) => void;
  /** Render hidden inputs so a native <form action={serverAction}> submit includes these values. */
  includeHiddenInputs?: boolean;
}) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      {includeHiddenInputs && (
        <>
          <input type="hidden" name="depth" value={value.depth} />
          <input type="hidden" name="priority" value={value.priority} />
          <input type="hidden" name="cardCount" value={value.cardCount} />
          <input type="hidden" name="difficulty" value={value.difficulty} />
        </>
      )}

      <div className="space-y-1.5">
        <Label className="text-xs text-muted-foreground">Study depth</Label>
        <Select value={value.depth} onValueChange={(v) => onChange({ ...value, depth: v as GenerationSettingsState["depth"] })}>
          <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="quick">Quick</SelectItem>
            <SelectItem value="normal">Normal</SelectItem>
            <SelectItem value="detailed">Detailed</SelectItem>
            <SelectItem value="comprehensive">Comprehensive</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-1.5">
        <Label className="text-xs text-muted-foreground">Priority</Label>
        <Select value={value.priority} onValueChange={(v) => onChange({ ...value, priority: v as GenerationSettingsState["priority"] })}>
          <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="everything">Everything</SelectItem>
            <SelectItem value="most_testable">Most Testable</SelectItem>
            <SelectItem value="definitions">Definitions</SelectItem>
            <SelectItem value="conceptual">Conceptual Understanding</SelectItem>
            <SelectItem value="formulas">Formulas</SelectItem>
            <SelectItem value="dates_facts">Dates / Facts</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-1.5">
        <Label className="text-xs text-muted-foreground">Number of cards</Label>
        <Select value={value.cardCount} onValueChange={(v) => onChange({ ...value, cardCount: v as GenerationSettingsState["cardCount"] })}>
          <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="ai_decide">AI Decide</SelectItem>
            <SelectItem value="20">20</SelectItem>
            <SelectItem value="50">50</SelectItem>
            <SelectItem value="100">100</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-1.5">
        <Label className="text-xs text-muted-foreground">Difficulty</Label>
        <Select value={value.difficulty} onValueChange={(v) => onChange({ ...value, difficulty: v as GenerationSettingsState["difficulty"] })}>
          <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="basic">Basic</SelectItem>
            <SelectItem value="college">College</SelectItem>
            <SelectItem value="advanced">Advanced</SelectItem>
          </SelectContent>
        </Select>
      </div>
    </div>
  );
}
