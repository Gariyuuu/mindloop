import { NextResponse } from "next/server";
import { db } from "@/db";
import { sourceDocuments } from "@/db/schema";
import { getOrCreateUser } from "@/lib/auth";
import { parseDocument, UnsupportedFileTypeError, wordCount } from "@/lib/parsing";

export const maxDuration = 60;

const MAX_FILE_BYTES = 20 * 1024 * 1024; // 20MB

export async function POST(req: Request) {
  const user = await getOrCreateUser();

  const formData = await req.formData();
  const file = formData.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "No file provided." }, { status: 400 });
  }
  if (file.size > MAX_FILE_BYTES) {
    return NextResponse.json({ error: "File is too large. Max size is 20MB." }, { status: 413 });
  }

  const buffer = Buffer.from(await file.arrayBuffer());

  try {
    const parsed = await parseDocument(file.name, buffer);
    if (parsed.text.trim().length < 20) {
      return NextResponse.json(
        { error: "Couldn't extract readable text from this file. It may be scanned/image-only." },
        { status: 422 }
      );
    }

    const ext = file.name.split(".").pop()?.toLowerCase() ?? "txt";
    const [doc] = await db
      .insert(sourceDocuments)
      .values({
        userId: user.id,
        title: file.name.replace(/\.[^.]+$/, ""),
        kind: ext,
        rawText: parsed.text,
        sections: parsed.sections,
        wordCount: wordCount(parsed.text),
        pageCount: parsed.pageCount,
        status: "ready",
      })
      .returning();

    return NextResponse.json({ document: doc });
  } catch (err) {
    if (err instanceof UnsupportedFileTypeError) {
      return NextResponse.json({ error: err.message }, { status: 415 });
    }
    console.error("Document parse failed", err);
    return NextResponse.json({ error: "Failed to read this document. Please try another file." }, { status: 500 });
  }
}
