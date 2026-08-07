import Link from "next/link";
import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { Button } from "@/components/ui/button";
import { LogoMark, LogoWordmark } from "@/components/brand/logo-mark";
import { ArrowRight, ClipboardPaste, Layers, Brain, ListChecks, Grid3x3, Zap, Sparkles } from "lucide-react";

export default async function LandingPage() {
  const { userId } = await auth();
  if (userId) redirect("/home");

  const features = [
    { icon: Layers, title: "Flashcards", desc: "Click, flip, swipe. Star what matters, drill what's weak." },
    { icon: Brain, title: "Learn", desc: "Adaptive spaced review that mixes question types until you've truly got it." },
    { icon: ListChecks, title: "Tests", desc: "Custom practice exams with instant grading and a mistakes-only redo." },
    { icon: Grid3x3, title: "Match", desc: "Beat your best time pairing terms to definitions." },
    { icon: Zap, title: "Blast", desc: "Fast-paced recall with streaks, multipliers, and rising speed." },
    { icon: Sparkles, title: "AI Tutor", desc: "Ask questions grounded only in your own material — no fake citations." },
  ];

  return (
    <div className="min-h-screen">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
        <LogoWordmark />
        <nav className="flex items-center gap-2">
          <Button asChild variant="ghost">
            <Link href="/updates">Patch Notes</Link>
          </Button>
          <Button asChild variant="ghost">
            <Link href="/sign-in">Sign in</Link>
          </Button>
          <Button asChild>
            <Link href="/sign-up">Get started</Link>
          </Button>
        </nav>
      </header>

      <section className="mx-auto flex max-w-4xl flex-col items-center px-6 py-20 text-center">
        <div className="mb-6 flex size-16 items-center justify-center rounded-3xl bg-loop-gradient shadow-lg shadow-primary/20">
          <LogoMark size={36} className="[&_path]:stroke-white [&_circle]:fill-white" />
        </div>
        <h1 className="font-display text-4xl font-bold tracking-tight sm:text-5xl">
          Turn any study guide into a <span className="text-gradient-loop">study engine</span>.
        </h1>
        <p className="mt-5 max-w-2xl text-balance text-lg text-muted-foreground">
          Paste your notes or upload a document. Mindloop extracts the real concepts, builds
          contextual examples grounded in your own material, and turns it into flashcards,
          adaptive quizzes, practice tests, and an AI tutor — so you review, test, and find
          your weak spots until it sticks.
        </p>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <Button asChild size="lg" className="rounded-full">
            <Link href="/sign-up">
              Start studying free <ArrowRight className="size-4" />
            </Link>
          </Button>
          <Button asChild size="lg" variant="outline" className="rounded-full">
            <Link href="/try">
              <ClipboardPaste className="size-4" /> Try without an account
            </Link>
          </Button>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-6 pb-24">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((f) => (
            <div key={f.title} className="card-hover rounded-2xl border border-border bg-card p-6">
              <div className="mb-3 flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <f.icon className="size-5" />
              </div>
              <h3 className="font-display font-semibold">{f.title}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      <footer className="border-t border-border py-8 text-center text-sm text-muted-foreground">
        <p>Mindloop — the study loop: content → understand → structure → review → test → mastery.</p>
      </footer>
    </div>
  );
}
