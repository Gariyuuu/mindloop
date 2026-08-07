"use server";

import { db } from "@/db";
import { subjects, units, examDates } from "@/db/schema";
import { getOrCreateUser } from "@/lib/auth";
import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";

const SUBJECT_COLORS = ["violet", "amber", "emerald", "rose", "sky", "fuchsia"] as const;

export async function createSubject(input: { name: string; icon?: string }) {
  const user = await getOrCreateUser();
  const color = SUBJECT_COLORS[Math.floor(Math.random() * SUBJECT_COLORS.length)];
  const [subject] = await db
    .insert(subjects)
    .values({ userId: user.id, name: input.name.trim(), icon: input.icon ?? "book", color })
    .returning();
  revalidatePath("/library");
  revalidatePath("/home");
  return subject;
}

export async function deleteSubject(subjectId: string) {
  const user = await getOrCreateUser();
  await db.delete(subjects).where(and(eq(subjects.id, subjectId), eq(subjects.userId, user.id)));
  revalidatePath("/library");
}

export async function createUnit(input: { subjectId: string; name: string }) {
  const user = await getOrCreateUser();
  const subject = await db.query.subjects.findFirst({
    where: and(eq(subjects.id, input.subjectId), eq(subjects.userId, user.id)),
  });
  if (!subject) throw new Error("Subject not found");
  const [unit] = await db.insert(units).values({ subjectId: subject.id, name: input.name.trim() }).returning();
  revalidatePath(`/library/${subject.id}`);
  return unit;
}

export async function setExamDate(input: { subjectId?: string; unitId?: string; name: string; date: Date }) {
  const user = await getOrCreateUser();
  const [exam] = await db
    .insert(examDates)
    .values({ userId: user.id, subjectId: input.subjectId, unitId: input.unitId, name: input.name, date: input.date })
    .returning();
  revalidatePath("/home");
  return exam;
}

export async function deleteExamDate(examId: string) {
  const user = await getOrCreateUser();
  await db.delete(examDates).where(and(eq(examDates.id, examId), eq(examDates.userId, user.id)));
  revalidatePath("/home");
}
