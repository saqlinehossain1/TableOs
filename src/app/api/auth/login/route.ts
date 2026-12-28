import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { accounts, restaurants, staffMembers } from "@/db/schema";
import { setSessionCookie, verifySecret } from "@/lib/auth";
import { effectiveStatus } from "@/lib/plans";
import { readJson } from "@/lib/read-json";
import { checkSharedLimit, refundSharedLimit } from "@/lib/shared-limit";
import { getClientIp } from "@/lib/utils";
import { loginSchema } from "@/lib/validation";

/**
 * The hash of a random word nobody knows. An unknown email is checked against
 * it, because a quick answer would tell which emails have an account.
 */
const NOBODY = "$2b$10$BwrllNxKTP5wOIY6qI7GzOP9vwcFEQRLkeTybpHCY1eNNW3Rjg7hy";

const WINDOW_MS = 15 * 60 * 1000;

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await readJson(request);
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
  // One place may try 10 times. All places together may try 30 times, since
  // someone who guesses can come from many addresses.
  const limits = [
    { name: `login:${ip}:${email}`, max: 10 },
    { name: `login:${email}`, max: 30 },
  ];
  for (const { name, max } of limits) {
    const rate = await checkSharedLimit(name, max, WINDOW_MS);
    if (rate.allowed) continue;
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

  const passwordValid = await verifySecret(password, account?.passwordHash ?? NOBODY);
  if (!account?.isActive || !passwordValid) {
    return NextResponse.json(
      { error: "Invalid email or password." },
      { status: 401 },
    );
  }

  await Promise.all(limits.map(({ name }) => refundSharedLimit(name)));

  if (account.globalRole === "SUPER_ADMIN") {
    await setSessionCookie({
      sessionType: "ACCOUNT",
      accountId: account.id,
      globalRole: "SUPER_ADMIN",
      name: account.fullName,
    }, account.passwordHash);
    return NextResponse.json({ ok: true, redirectTo: "/super-admin" });
  }

  const [membership] = await db
    .select({
      staffId: staffMembers.id,
      staffRole: staffMembers.role,
      staffActive: staffMembers.isActive,
      restaurantId: restaurants.id,
      subscriptionStatus: restaurants.subscriptionStatus,
      planEndsAt: restaurants.planEndsAt,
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
  }, account.passwordHash);

  const status = effectiveStatus(membership);
  let redirectTo = "/admin";
  if (
    status === "PENDING_APPROVAL" ||
    status === "REJECTED"
  ) {
    redirectTo = "/pending-approval";
  } else if (status === "SUSPENDED") {
    redirectTo = "/suspended";
  } else if (membership.staffRole === "KITCHEN") {
    redirectTo = "/kitchen";
  } else if (membership.staffRole === "WAITER") {
    redirectTo = "/staff";
  }

  return NextResponse.json({ ok: true, redirectTo });
}
