import { notFound } from "next/navigation";
import { getOrCreateUser } from "@/lib/auth";
import { db } from "@/db";
import { sourceDocuments, summaries } from "@/db/schema";
import { and, desc, eq } from "drizzle-orm";
import { SummaryWorkspace } from "@/components/study/summary-workspace";

export const metadata = { title: "Summarize" };

export default async function DocumentSummaryPage({
  params,
}: {
  params: Promise<{ documentId: string }>;
}) {
  const { documentId } = await params;
  const user = await getOrCreateUser();

  const doc = await db.query.sourceDocuments.findFirst({
    where: and(eq(sourceDocuments.id, documentId), eq(sourceDocuments.userId, user.id)),
  });
  if (!doc) notFound();

  const latestSummary = await db.query.summaries.findFirst({
    where: eq(summaries.sourceDocumentId, documentId),
    orderBy: [desc(summaries.createdAt)],
  });

  return (
    <div className="mx-auto max-w-4xl space-y-6 p-6">
      <div>
        <h1 className="font-display text-2xl font-semibold">{doc.title}</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {doc.wordCount.toLocaleString()} words{doc.pageCount ? ` · ${doc.pageCount} pages` : ""} · pick a summary style
        </p>
      </div>
      <SummaryWorkspace documentId={documentId} initialSummary={latestSummary ?? null} />
    </div>
  );
}
