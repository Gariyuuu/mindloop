import { notFound } from "next/navigation";
import { getOrCreateUser } from "@/lib/auth";
import { getStudySetDetail, getBestGameScore } from "@/server/queries";
import { BlastGame } from "@/components/study/blast-game";

export default async function BlastPage({ params }: { params: Promise<{ setId: string }> }) {
  const { setId } = await params;
  const user = await getOrCreateUser();
  const set = await getStudySetDetail(user.id, setId);
  if (!set) notFound();
  if (set.terms.length < 4) {
    return <p className="p-6 text-sm text-muted-foreground">Blast needs at least 4 terms to generate answer choices.</p>;
  }

  const best = await getBestGameScore(user.id, setId, "blast");

  return (
    <BlastGame
      studySetId={setId}
      terms={set.terms.map((t) => ({ id: t.id, term: t.term, definition: t.definition }))}
      highScore={best?.score ?? 0}
    />
  );
}
