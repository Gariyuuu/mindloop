import { notFound } from "next/navigation";
import { getOrCreateUser } from "@/lib/auth";
import { getStudySetDetail, getBestGameScore } from "@/server/queries";
import { MatchGame } from "@/components/study/match-game";

export default async function MatchPage({ params }: { params: Promise<{ setId: string }> }) {
  const { setId } = await params;
  const user = await getOrCreateUser();
  const set = await getStudySetDetail(user.id, setId);
  if (!set) notFound();

  const best = await getBestGameScore(user.id, setId, "match");

  return (
    <MatchGame
      studySetId={setId}
      terms={set.terms.map((t) => ({ id: t.id, term: t.term, definition: t.definition, matchText: t.matchText }))}
      bestTimeMs={best?.timeMs ?? null}
    />
  );
}
