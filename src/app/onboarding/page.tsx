import { getOrCreateUser } from "@/lib/auth";
import { OnboardingWizard } from "@/components/study/onboarding-wizard";

export const metadata = { title: "Welcome" };

export default async function OnboardingPage() {
  await getOrCreateUser();
  return <OnboardingWizard />;
}
