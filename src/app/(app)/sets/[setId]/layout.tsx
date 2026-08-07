import { notFound } from "next/navigation";
import { getOrCreateUser } from "@/lib/auth";
import { getStudySetDetail } from "@/server/queries";
import { SetModeTabs } from "@/components/study/set-mode-tabs";
import { SetHeader } from "@/components/study/set-header";

export default async function StudySetLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ setId: string }>;
}) {
  const { setId } = await params;
  const user = await getOrCreateUser();
  const set = await getStudySetDetail(user.id, setId);
  if (!set) notFound();

  return (
    <div className="flex min-h-full flex-col">
      <div className="px-6 pt-6">
        <SetHeader set={set} />
      </div>
      <div className="mt-4">
        <SetModeTabs setId={setId} />
      </div>
      <div className="flex-1">{children}</div>
    </div>
  );
}
