import { notFound } from "next/navigation";
import { getOrCreateUser } from "@/lib/auth";
import { getStudySetDetail, getTermMastery } from "@/server/queries";
import { FlashcardsSession } from "@/components/study/flashcards-session";

export default async function FlashcardsPage({ params }: { params: Promise<{ setId: string }> }) {
  const { setId } = await params;
  const user = await getOrCreateUser();
  const set = await getStudySetDetail(user.id, setId);
  if (!set) notFound();

  const mastery = await getTermMastery(user.id, set.terms.map((t) => t.id));
  const masteryByTerm = new Map(mastery.map((m) => [m.termId, m.level]));

  const terms = set.terms.map((t) => ({
    id: t.id,
    term: t.term,
    definition: t.definition,
    example: t.example,
    notes: t.notes,
    isStarred: t.isStarred,
    masteryLevel: masteryByTerm.get(t.id),
  }));

  return <FlashcardsSession studySetId={setId} terms={terms} />;
}
