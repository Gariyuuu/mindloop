import Link from "next/link";
import { getOrCreateUser } from "@/lib/auth";
import { getLibrarySets } from "@/server/queries";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/study/empty-state";
import { Sparkles } from "lucide-react";

export const metadata = { title: "AI Tutor" };

export default async function TutorPickerPage() {
  const user = await getOrCreateUser();
  const sets = await getLibrarySets(user.id);

  return (
    <div className="mx-auto max-w-2xl space-y-6 p-6">
      <div>
        <h1 className="font-display text-2xl font-semibold">AI Tutor</h1>
        <p className="mt-1 text-sm text-muted-foreground">Choose a study set to chat about — the tutor stays grounded in that material.</p>
      </div>

      {sets.length === 0 ? (
        <EmptyState
          icon="loop"
          title="No study sets yet"
          description="Create a study set first, then come back to chat with the tutor about it."
          action={{ href: "/new", label: "Create Study Set" }}
        />
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {sets.map((s) => (
            <Link key={s.id} href={`/sets/${s.id}/tutor`}>
              <Card className="card-hover h-full gap-2 rounded-2xl p-4">
                <Sparkles className="size-4 text-primary" />
                <p className="text-sm font-medium">{s.title}</p>
                <p className="text-xs text-muted-foreground">{s.terms.length} terms</p>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
