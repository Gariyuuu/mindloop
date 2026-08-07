"use server";

import { db } from "@/db";
import { sourceDocuments } from "@/db/schema";
import { getOrCreateUser } from "@/lib/auth";
import { wordCount } from "@/lib/parsing";
import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";

export async function createPastedDocument(input: { text: string; title?: string }) {
  const user = await getOrCreateUser();
  const [doc] = await db
    .insert(sourceDocuments)
    .values({
      userId: user.id,
      title: input.title?.trim() || "Pasted notes",
      kind: "pasted_text",
      rawText: input.text,
      wordCount: wordCount(input.text),
      status: "ready",
    })
    .returning();
  return doc;
}

export async function deleteDocument(documentId: string) {
  const user = await getOrCreateUser();
  await db.delete(sourceDocuments).where(and(eq(sourceDocuments.id, documentId), eq(sourceDocuments.userId, user.id)));
  revalidatePath("/library");
}
