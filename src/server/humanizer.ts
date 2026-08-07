"use server";

import { getOrCreateUser } from "@/lib/auth";
import { AIProvider } from "@/lib/ai/provider";

export async function humanizeText(input: { text: string; tone: string }) {
  await getOrCreateUser();
  if (!input.text.trim()) throw new Error("Paste some text first.");
  return AIProvider.humanizeText(input);
}
