import { notFound } from "next/navigation";
import { getOrCreateUser } from "@/lib/auth";
import { getStudySetDetail, getTermMastery } from "@/server/queries";
import { LearnSession } from "@/components/study/learn-session";
import type { MasteryLevel } from "@/lib/mastery";

export default async function LearnPage({ params }: { params: Promise<{ setId: string }> }) {
  const { setId } = await params;
  const user = await getOrCreateUser();
  const set = await getStudySetDetail(user.id, setId);
  if (!set) notFound();

  const mastery = await getTermMastery(user.id, set.terms.map((t) => t.id));
  const masteryByTerm = new Map(mastery.map((m) => [m.termId, m.level as MasteryLevel]));

  const terms = set.terms.map((t) => ({
    id: t.id,
    term: t.term,
    definition: t.definition,
    example: t.example,
    masteryLevel: masteryByTerm.get(t.id) ?? ("new" as MasteryLevel),
  }));

  return <LearnSession studySetId={setId} terms={terms} />;
}
