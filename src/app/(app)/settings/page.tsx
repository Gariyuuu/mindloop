import { getOrCreateUser } from "@/lib/auth";
import { SettingsForm } from "@/components/study/settings-form";
import { Card } from "@/components/ui/card";
import { UserProfile } from "@clerk/nextjs";
import { currentProviderName } from "@/lib/ai/models";
import { Badge } from "@/components/ui/badge";

export const metadata = { title: "Settings" };

export default async function SettingsPage() {
  const user = await getOrCreateUser();
  const provider = currentProviderName();

  return (
    <div className="mx-auto max-w-2xl space-y-6 p-6">
      <div>
        <h1 className="font-display text-2xl font-semibold">Settings</h1>
        <p className="mt-1 text-sm text-muted-foreground">Tune Mindloop to how you study.</p>
      </div>

      <SettingsForm
        initial={{
          soundEnabled: user.soundEnabled,
          animationsEnabled: user.animationsEnabled,
          defaultStudyMode: user.defaultStudyMode,
          defaultTestLength: user.defaultTestLength,
          defaultDifficulty: user.defaultDifficulty,
        }}
      />

      <Card className="space-y-3 rounded-2xl p-5">
        <h2 className="font-display font-semibold">AI provider</h2>
        <div className="flex items-center justify-between">
          <p className="text-xs text-muted-foreground">Configured via the AI_PROVIDER environment variable.</p>
          <Badge variant="secondary" className="capitalize">{provider}</Badge>
        </div>
      </Card>

      <Card className="rounded-2xl p-5">
        <h2 className="mb-3 font-display font-semibold">Account</h2>
        <div className="[&_.cl-rootBox]:w-full [&_.cl-card]:shadow-none [&_.cl-card]:border-0 [&_.cl-card]:p-0">
          <UserProfile routing="hash" />
        </div>
      </Card>
    </div>
  );
}
