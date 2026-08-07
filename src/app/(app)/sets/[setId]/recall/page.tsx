import { notFound } from "next/navigation";
import { getOrCreateUser } from "@/lib/auth";
import { getStudySetDetail } from "@/server/queries";
import { RecallSession } from "@/components/study/recall-session";

export default async function RecallPage({ params }: { params: Promise<{ setId: string }> }) {
  const { setId } = await params;
  const user = await getOrCreateUser();
  const set = await getStudySetDetail(user.id, setId);
  if (!set) notFound();

  const terms = set.terms.map((t) => ({
    id: t.id,
    term: t.term,
    definition: t.definition,
    relatedConcepts: t.relatedConcepts ?? [],
    sourceExcerpt: t.sourceExcerpt,
  }));

  return <RecallSession studySetId={setId} terms={terms} />;
}
