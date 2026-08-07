import { auth, currentUser } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";
import type { InferSelectModel } from "drizzle-orm";
import { seedDemoContentIfNeeded } from "@/server/seed-demo";

export type DbUser = InferSelectModel<typeof users>;

async function ensureDemoSeeded(user: DbUser): Promise<DbUser> {
  if (user.hasSeededDemo) return user;
  await seedDemoContentIfNeeded(user.id).catch((err) => console.error("Demo seed failed", err));
  return { ...user, hasSeededDemo: true };
}

/**
 * Just-in-time user sync: the first authenticated request for a Clerk user
 * creates their Mindloop row. This keeps local dev working without needing
 * a publicly reachable webhook URL, while /api/webhooks/clerk (if
 * configured) keeps profile fields fresh in production. Demo-content seeding
 * is idempotent (see seedDemoContentIfNeeded) so it's safe to check on every
 * resolution path here, including when the webhook wins the race to create
 * the row first.
 */
export async function getOrCreateUser(): Promise<DbUser> {
  const { userId } = await auth();
  if (!userId) redirect("/sign-in");

  const existing = await db.query.users.findFirst({ where: eq(users.clerkId, userId) });
  if (existing) return ensureDemoSeeded(existing);

  const clerkUser = await currentUser();
  const [created] = await db
    .insert(users)
    .values({
      clerkId: userId,
      email: clerkUser?.primaryEmailAddress?.emailAddress ?? null,
      name: clerkUser?.fullName ?? clerkUser?.username ?? null,
      imageUrl: clerkUser?.imageUrl ?? null,
    })
    .onConflictDoNothing({ target: users.clerkId })
    .returning();

  if (created) return ensureDemoSeeded(created);

  // Race: another request (or the webhook) created it first.
  const row = await db.query.users.findFirst({ where: eq(users.clerkId, userId) });
  if (!row) throw new Error("Failed to sync user");
  return ensureDemoSeeded(row);
}

export async function requireUserId(): Promise<string> {
  const { userId } = await auth();
  if (!userId) redirect("/sign-in");
  return userId;
}
