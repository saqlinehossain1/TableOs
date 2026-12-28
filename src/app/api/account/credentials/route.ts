import { and, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { accounts } from "@/db/schema";
import {
  getVerifiedSession,
  hashSecret,
  setSessionCookie,
  verifySecret,
} from "@/lib/auth";
import { MIN_ADMIN_PASSWORD } from "@/lib/password-rules";
import { readJson } from "@/lib/read-json";
import { checkSharedLimit, refundSharedLimit } from "@/lib/shared-limit";
import { isDuplicate } from "@/lib/utils";
import { changeCredentialsSchema } from "@/lib/validation";

const refuse = (error: string, status: number) =>
  NextResponse.json({ error }, { status });

/** People change their own email and password here, never someone else's. */
export async function PATCH(request: Request) {
  const session = await getVerifiedSession();
  if (!session) return refuse("Unauthorized", 401);
  // Support View is a visit, and staff with a PIN have no email or password.
  if (
    !session.account ||
    (session.kind === "RESTAURANT_STAFF" && session.supportSession)
  ) {
    return refuse("Only the account holder can change this.", 403);
  }

  let body: unknown;
  try {
    body = await readJson(request);
  } catch {
    return refuse("Invalid JSON payload", 400);
  }
  const parsed = changeCredentialsSchema.safeParse(body);
  if (!parsed.success) {
    return refuse(parsed.error.issues[0]?.message || "Invalid input", 400);
  }
  const { currentPassword, email, newPassword } = parsed.data;
  const isSuperAdmin = session.kind === "SUPER_ADMIN";
  if (isSuperAdmin && newPassword && newPassword.length < MIN_ADMIN_PASSWORD) {
    return refuse(`Use at least ${MIN_ADMIN_PASSWORD} characters.`, 400);
  }

  const { id } = session.account;
  const limitKey = `own-password:${id}`;
  const rate = await checkSharedLimit(limitKey, 10, 15 * 60 * 1000);
  if (!rate.allowed) {
    return refuse(`Too many tries. Retry in ${rate.retryAfterSeconds}s.`, 429);
  }

  const db = getDb();
  const [{ passwordHash: oldHash }] = await db
    .select({ passwordHash: accounts.passwordHash })
    .from(accounts)
    .where(eq(accounts.id, id));
  if (!(await verifySecret(currentPassword, oldHash))) {
    return refuse("The current password is wrong.", 422);
  }
  await refundSharedLimit(limitKey);

  const passwordHash = newPassword ? await hashSecret(newPassword) : oldHash;
  let saved: { email: string; fullName: string } | undefined;
  try {
    [saved] = await db
      .update(accounts)
      .set({ ...(email && { email }), passwordHash, updatedAt: new Date() })
      // Someone else may have changed the password since it was checked.
      .where(and(eq(accounts.id, id), eq(accounts.passwordHash, oldHash)))
      .returning({ email: accounts.email, fullName: accounts.fullName });
  } catch (error) {
    if (!isDuplicate(error)) throw error;
    return refuse("Another account already uses this email.", 409);
  }
  if (!saved) return refuse("The current password is wrong.", 422);

  // A new password ends every session, so this browser gets a fresh one.
  if (newPassword) {
    await setSessionCookie(
      {
        sessionType: "ACCOUNT",
        accountId: id,
        name: saved.fullName,
        ...(session.kind === "SUPER_ADMIN"
          ? { globalRole: "SUPER_ADMIN" }
          : {
              globalRole: "USER",
              staffId: session.staff.id,
              restaurantId: session.restaurant.id,
              restaurantRole: session.staff.role,
            }),
      },
      passwordHash,
    );
  }
  return NextResponse.json({ email: saved.email });
}
