"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { BookOpen, Home, LineChart, Plus, Settings, Sparkles, Layers, Brain, ListChecks, Grid3x3, Zap } from "lucide-react";

export function CommandPalette() {
  const [open, setOpen] = useState(false);
  const router = useRouter();

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((v) => !v);
      }
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, []);

  const go = (href: string) => {
    setOpen(false);
    router.push(href);
  };

  return (
    <CommandDialog open={open} onOpenChange={setOpen} title="Search Mindloop" description="Jump to anything">
      <CommandInput placeholder="Search sets, jump to a page, or run a command…" />
      <CommandList>
        <CommandEmpty>No results found.</CommandEmpty>
        <CommandGroup heading="Navigate">
          <CommandItem onSelect={() => go("/home")}>
            <Home /> Home
          </CommandItem>
          <CommandItem onSelect={() => go("/library")}>
            <BookOpen /> Library
          </CommandItem>
          <CommandItem onSelect={() => go("/progress")}>
            <LineChart /> Progress
          </CommandItem>
          <CommandItem onSelect={() => go("/tutor")}>
            <Sparkles /> AI Tutor
          </CommandItem>
          <CommandItem onSelect={() => go("/settings")}>
            <Settings /> Settings
          </CommandItem>
        </CommandGroup>
        <CommandGroup heading="Create">
          <CommandItem onSelect={() => go("/new")}>
            <Plus /> Create Study Set
          </CommandItem>
        </CommandGroup>
        <CommandGroup heading="Study">
          <CommandItem onSelect={() => go("/library?filter=weakest")}>
            <Brain /> Open Weak Topics
          </CommandItem>
          <CommandItem onSelect={() => go("/library")}>
            <Layers /> Start Flashcards
          </CommandItem>
          <CommandItem onSelect={() => go("/library")}>
            <ListChecks /> Generate Test
          </CommandItem>
          <CommandItem onSelect={() => go("/library")}>
            <Grid3x3 /> Play Match
          </CommandItem>
          <CommandItem onSelect={() => go("/library")}>
            <Zap /> Play Blast
          </CommandItem>
        </CommandGroup>
      </CommandList>
    </CommandDialog>
  );
}
