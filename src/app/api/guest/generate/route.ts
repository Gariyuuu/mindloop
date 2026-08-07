import { NextResponse } from "next/server";
import { AIProvider } from "@/lib/ai/provider";
import { wordCount } from "@/lib/parsing";

export const maxDuration = 60;

/** Guest mode: no account, no persistence — generates a temporary set in memory only. */
export async function POST(req: Request) {
  const { text } = (await req.json()) as { text?: string };
  if (!text || wordCount(text) < 20) {
    return NextResponse.json({ error: "Paste at least a few sentences of study material." }, { status: 400 });
  }

  try {
    const extraction = await AIProvider.extractStudySet({
      text,
      depth: "quick",
      priority: "most_testable",
      cardCount: 15,
      difficulty: "college",
    });
    return NextResponse.json({ title: extraction.suggestedTitle, terms: extraction.terms.slice(0, 15) });
  } catch (err) {
    console.error("Guest generation failed", err);
    return NextResponse.json({ error: "Generation failed. Please try again." }, { status: 500 });
  }
}
