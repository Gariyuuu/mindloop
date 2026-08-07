import { Webhook } from "svix";
import { headers } from "next/headers";
import { db } from "@/db";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";
import { seedDemoContentIfNeeded } from "@/server/seed-demo";

export async function POST(req: Request) {
  const secret = process.env.CLERK_WEBHOOK_SECRET;
  if (!secret) {
    return new Response("CLERK_WEBHOOK_SECRET not configured", { status: 500 });
  }

  const headerPayload = await headers();
  const svixId = headerPayload.get("svix-id");
  const svixTimestamp = headerPayload.get("svix-timestamp");
  const svixSignature = headerPayload.get("svix-signature");
  if (!svixId || !svixTimestamp || !svixSignature) {
    return new Response("Missing svix headers", { status: 400 });
  }

  const body = await req.text();
  const wh = new Webhook(secret);

  let event: { type: string; data: Record<string, unknown> };
  try {
    event = wh.verify(body, {
      "svix-id": svixId,
      "svix-timestamp": svixTimestamp,
      "svix-signature": svixSignature,
    }) as typeof event;
  } catch {
    return new Response("Invalid webhook signature", { status: 400 });
  }

  const data = event.data as {
    id: string;
    email_addresses?: { id: string; email_address: string }[];
    primary_email_address_id?: string;
    first_name?: string | null;
    last_name?: string | null;
    image_url?: string | null;
  };

  if (event.type === "user.created" || event.type === "user.updated") {
    const primaryEmail = data.email_addresses?.find((e) => e.id === data.primary_email_address_id)?.email_address;
    const name = [data.first_name, data.last_name].filter(Boolean).join(" ") || null;

    const [row] = await db
      .insert(users)
      .values({ clerkId: data.id, email: primaryEmail ?? null, name, imageUrl: data.image_url ?? null })
      .onConflictDoUpdate({
        target: users.clerkId,
        set: { email: primaryEmail ?? null, name, imageUrl: data.image_url ?? null },
      })
      .returning({ id: users.id });

    if (row) {
      await seedDemoContentIfNeeded(row.id).catch((err) => console.error("Demo seed failed (webhook)", err));
    }
  }

  if (event.type === "user.deleted") {
    await db.delete(users).where(eq(users.clerkId, data.id));
  }

  return new Response("ok", { status: 200 });
}
