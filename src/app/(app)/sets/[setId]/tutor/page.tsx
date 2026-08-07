import { notFound } from "next/navigation";
import { getOrCreateUser } from "@/lib/auth";
import { getStudySetDetail } from "@/server/queries";
import { TutorChat } from "@/components/study/tutor-chat";

export default async function SetTutorPage({ params }: { params: Promise<{ setId: string }> }) {
  const { setId } = await params;
  const user = await getOrCreateUser();
  const set = await getStudySetDetail(user.id, setId);
  if (!set) notFound();

  return <TutorChat studySetId={setId} title={set.title} />;
}
