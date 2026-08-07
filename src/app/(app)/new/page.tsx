import { getOrCreateUser } from "@/lib/auth";
import { db } from "@/db";
import { subjects, units } from "@/db/schema";
import { eq } from "drizzle-orm";
import { NewStudySetForm } from "@/components/study/new-study-set-form";

export const metadata = { title: "Create Study Set" };

export default async function NewStudySetPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const { tab } = await searchParams;
  const user = await getOrCreateUser();
  const rows = await db.query.subjects.findMany({
    where: eq(subjects.userId, user.id),
    with: { units: { orderBy: [units.position] } },
  });

  return (
    <div className="mx-auto max-w-3xl space-y-6 p-6">
      <div>
        <h1 className="font-display text-2xl font-semibold">Create a Study Set</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Mindloop reads your material and builds definitions, contextual examples, and practice questions grounded in it.
        </p>
      </div>
      <NewStudySetForm subjects={rows} defaultTab={tab === "upload" ? "upload" : "paste"} />
    </div>
  );
}
