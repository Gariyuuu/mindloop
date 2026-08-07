import { notFound } from "next/navigation";
import { getOrCreateUser } from "@/lib/auth";
import { getStudySetDetail } from "@/server/queries";
import { TestWorkspace } from "@/components/study/test-workspace";

export default async function TestPage({ params }: { params: Promise<{ setId: string }> }) {
  const { setId } = await params;
  const user = await getOrCreateUser();
  const set = await getStudySetDetail(user.id, setId);
  if (!set) notFound();

  const existingQuestions = set.questions.map((q) => ({
    id: q.id,
    type: q.type,
    prompt: q.prompt,
    choices: q.choices,
    answer: q.answer,
    explanation: q.explanation,
    difficulty: q.difficulty,
    topic: q.topic,
  }));

  return (
    <div className="p-6">
      <TestWorkspace studySetId={setId} existingQuestions={existingQuestions} />
    </div>
  );
}
