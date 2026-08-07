"use server";

import { db } from "@/db";
import { users } from "@/db/schema";
import { getOrCreateUser } from "@/lib/auth";
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";

export async function updateUserSettings(patch: Partial<{
  theme: string;
  soundEnabled: boolean;
  animationsEnabled: boolean;
  defaultStudyMode: string;
  defaultTestLength: number;
  defaultDifficulty: string;
}>) {
  const user = await getOrCreateUser();
  await db.update(users).set(patch).where(eq(users.id, user.id));
  revalidatePath("/settings");
}
