import { getOrCreateUser } from "@/lib/auth";
import { HumanizerWorkspace } from "@/components/study/humanizer-workspace";

export const metadata = { title: "Humanizer" };

export default async function HumanizerPage() {
  await getOrCreateUser();

  return (
    <div className="mx-auto max-w-5xl space-y-6 p-6">
      <div>
        <h1 className="font-display text-2xl font-semibold">Humanizer</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Rewrite stiff or AI-sounding text so it reads naturally — powered by Yuu no Sekai.
        </p>
      </div>
      <HumanizerWorkspace />
    </div>
  );
}
