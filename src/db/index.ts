import { drizzle } from "drizzle-orm/neon-http";
import { neon } from "@neondatabase/serverless";
import * as schema from "./schema";

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL is not set. Copy .env.example to .env.local and configure it.");
}

// The Neon HTTP driver issues its queries via fetch() under the hood, which
// Next.js's App Router patches for automatic caching/deduping. Without
// opting out, a write followed by a read in the same request can see a
// cached pre-write response (observed with demo-content seeding: the read
// right after the insert came back empty until the *next* request). no-store
// makes every query genuinely hit the database.
const sql = neon(process.env.DATABASE_URL, { fetchOptions: { cache: "no-store" } });

export const db = drizzle(sql, { schema });

/**
 * Wraps a *read* query so a Neon hiccup (quota, connection drop) degrades to
 * a safe empty value instead of throwing an uncaught error that crashes the
 * whole page with a 500. Logs server-side so the failure is still visible.
 * Never wrap a write (insert/update/delete) with this -- a failed mutation
 * must still surface to the caller.
 */
export async function safeQuery<T>(fn: () => Promise<T>, fallback: T): Promise<T> {
  try {
    return await fn();
  } catch (error) {
    console.error("[db] query failed, returning fallback:", error);
    return fallback;
  }
}
