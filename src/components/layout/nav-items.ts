import type { LucideIcon } from "lucide-react";
import { Home, Library, LineChart, Settings, Sparkles, ScrollText, Wand2 } from "lucide-react";

export type NavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
};

export const PRIMARY_NAV: NavItem[] = [
  { href: "/home", label: "Home", icon: Home },
  { href: "/library", label: "Library", icon: Library },
  { href: "/tutor", label: "AI Tutor", icon: Sparkles },
  { href: "/humanizer", label: "Humanizer", icon: Wand2 },
  { href: "/progress", label: "Progress", icon: LineChart },
  { href: "/updates", label: "Patch Notes", icon: ScrollText },
  { href: "/settings", label: "Settings", icon: Settings },
];

export const STUDY_MODE_NAV = [
  { href: "", label: "Overview" },
  { href: "/flashcards", label: "Flashcards" },
  { href: "/learn", label: "Learn" },
  { href: "/test", label: "Test" },
  { href: "/match", label: "Match" },
  { href: "/blast", label: "Blast" },
  { href: "/recall", label: "Active Recall" },
  { href: "/tutor", label: "Ask AI" },
] as const;
