import Link from "next/link";
import { LogoWordmark } from "@/components/brand/logo-mark";
import { GuestTryForm } from "@/components/study/guest-try-form";
import { Button } from "@/components/ui/button";

export const metadata = { title: "Try Mindloop" };

export default function TryPage() {
  return (
    <div className="min-h-screen">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
        <Link href="/"><LogoWordmark /></Link>
        <Button asChild variant="outline" size="sm">
          <Link href="/sign-up">Sign up</Link>
        </Button>
      </header>
      <div className="mx-auto max-w-2xl px-6 pb-16 text-center">
        <h1 className="font-display text-2xl font-semibold">Try it without an account</h1>
        <p className="mt-1 text-sm text-muted-foreground">Paste some notes and see Mindloop generate a study set. Nothing is saved.</p>
      </div>
      <GuestTryForm />
    </div>
  );
}
