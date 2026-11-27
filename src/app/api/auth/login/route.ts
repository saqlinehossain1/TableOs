import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { accounts, restaurants, staffMembers } from "@/db/schema";
import { setSessionCookie, verifySecret } from "@/lib/auth";
import { checkRateLimit } from "@/lib/rate-limit";
import { getClientIp } from "@/lib/utils";
import { loginSchema } from "@/lib/validation";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid credentials" },
      { status: 400 },
    );
  }

  const { email, password } = parsed.data;
  const ip = getClientIp(request.headers);
  const rate = checkRateLimit(`login:${ip}:${email}`, 10, 15 * 60 * 1000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: `Too many login attempts. Retry in ${rate.retryAfterSeconds}s.` },
      { status: 429 },
    );
  }

  const db = getDb();
  const [account] = await db
    .select()
    .from(accounts)
    .where(eq(accounts.email, email))
    .limit(1);

  if (!account || !account.isActive) {
    return NextResponse.json(
      { error: "Invalid email or password." },
      { status: 401 },
    );
  }

  const passwordValid = await verifySecret(password, account.passwordHash);
  if (!passwordValid) {
    return NextResponse.json(
      { error: "Invalid email or password." },
      { status: 401 },
    );
  }

  if (account.globalRole === "SUPER_ADMIN") {
    await setSessionCookie({
      sessionType: "ACCOUNT",
      accountId: account.id,
      globalRole: "SUPER_ADMIN",
      name: account.fullName,
    });
    return NextResponse.json({ ok: true, redirectTo: "/super-admin" });
  }

  const [membership] = await db
    .select({
      staffId: staffMembers.id,
      staffRole: staffMembers.role,
      staffActive: staffMembers.isActive,
      restaurantId: restaurants.id,
      subscriptionStatus: restaurants.subscriptionStatus,
    })
    .from(staffMembers)
    .innerJoin(restaurants, eq(staffMembers.restaurantId, restaurants.id))
    .where(eq(staffMembers.accountId, account.id))
    .limit(1);

  if (!membership || !membership.staffActive) {
    return NextResponse.json(
      { error: "No active restaurant membership found for this account." },
      { status: 403 },
    );
  }

  await setSessionCookie({
    sessionType: "ACCOUNT",
    accountId: account.id,
    staffId: membership.staffId,
    restaurantId: membership.restaurantId,
    globalRole: "USER",
    restaurantRole: membership.staffRole,
    name: account.fullName,
  });

  let redirectTo = "/admin";
  if (
    membership.subscriptionStatus === "PENDING_APPROVAL" ||
    membership.subscriptionStatus === "REJECTED"
  ) {
    redirectTo = "/pending-approval";
  } else if (membership.subscriptionStatus === "SUSPENDED") {
    redirectTo = "/suspended";
  } else if (membership.staffRole === "KITCHEN") {
    redirectTo = "/kitchen";
  } else if (membership.staffRole === "WAITER") {
    redirectTo = "/staff";
  }

  return NextResponse.json({ ok: true, redirectTo });
}
