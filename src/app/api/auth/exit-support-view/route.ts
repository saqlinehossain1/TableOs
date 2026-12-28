import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { accounts, auditLogs } from "@/db/schema";
import { getVerifiedSession, setSessionCookie } from "@/lib/auth";

export async function POST() {
  const session = await getVerifiedSession();
  if (
    !session ||
    session.kind !== "RESTAURANT_STAFF" ||
    !session.supportSession
  ) {
    return NextResponse.json({ error: "Not in Support View" }, { status: 400 });
  }

  const db = getDb();
  const [superAdmin] = await db
    .select({
      id: accounts.id,
      fullName: accounts.fullName,
      globalRole: accounts.globalRole,
      isActive: accounts.isActive,
      passwordHash: accounts.passwordHash,
    })
    .from(accounts)
    .where(eq(accounts.id, session.supportSession.impersonatedByAccountId))
    .limit(1);

  if (!superAdmin || !superAdmin.isActive || superAdmin.globalRole !== "SUPER_ADMIN") {
    return NextResponse.json({ error: "Super Admin account unavailable" }, { status: 403 });
  }

  await db.insert(auditLogs).values({
    actorAccountId: superAdmin.id,
    targetRestaurantId: session.restaurant.id,
    action: "SUPPORT_VIEW_END",
    metadata: JSON.stringify({
      restaurantName: session.restaurant.name,
      restaurantSlug: session.restaurant.slug,
    }),
  });

  await setSessionCookie({
    sessionType: "ACCOUNT",
    accountId: superAdmin.id,
    globalRole: "SUPER_ADMIN",
    name: superAdmin.fullName,
  }, superAdmin.passwordHash);

  return NextResponse.json({ redirectTo: "/super-admin" });
}
