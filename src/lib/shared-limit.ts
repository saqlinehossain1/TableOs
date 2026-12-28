import { createHash } from "crypto";
import { eq, lt, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { rateLimits } from "@/db/schema";

const keyHash = (key: string) => createHash("sha256").update(key).digest("hex");

/**
 * Counts one try in the database, so every server sees the same number. Meant
 * for passwords and PINs. rate-limit.ts keeps the lighter limits in memory.
 */
export async function checkSharedLimit(
  name: string,
  limit: number,
  windowMs: number,
) {
  const db = getDb();
  const now = new Date();
  const isOver = sql`${rateLimits.resetAt} <= ${now.toISOString()}::timestamptz`;
  const resetAt = new Date(now.getTime() + windowMs);
  const [row] = await db
    .insert(rateLimits)
    .values({ key: keyHash(name), count: 1, resetAt })
    .onConflictDoUpdate({
      target: rateLimits.key,
      set: {
        count: sql`case when ${isOver} then 1 else ${rateLimits.count} + 1 end`,
        resetAt: sql`case when ${isOver} then excluded.reset_at else ${rateLimits.resetAt} end`,
      },
    })
    .returning();

  // A first try is rare enough to clear old rows with.
  if (row.count === 1) await db.delete(rateLimits).where(lt(rateLimits.resetAt, now));

  return {
    allowed: row.count <= limit,
    retryAfterSeconds: Math.max(
      1,
      Math.ceil((row.resetAt.getTime() - now.getTime()) / 1000),
    ),
  };
}

/** Takes back one count, because only wrong tries should lock someone out. */
export async function refundSharedLimit(name: string) {
  await getDb()
    .update(rateLimits)
    .set({ count: sql`greatest(${rateLimits.count} - 1, 0)` })
    .where(eq(rateLimits.key, keyHash(name)));
}
