import { and, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/db";
import { accounts, auditLogs, restaurants, staffMembers } from "@/db/schema";
import { getVerifiedSession, setSessionCookie } from "@/lib/auth";
import { effectiveStatus } from "@/lib/plans";
import { readJson } from "@/lib/read-json";

const bodySchema = z.object({
  restaurantId: z.string().uuid(),
});

export async function POST(request: Request) {
  const session = await getVerifiedSession();
  if (!session || session.kind !== "SUPER_ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await readJson(request);
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const parsed = bodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid restaurant id" }, { status: 400 });
  }

  const db = getDb();
  const [restaurant] = await db
    .select()
    .from(restaurants)
    .where(eq(restaurants.id, parsed.data.restaurantId))
    .limit(1);

  if (!restaurant) {
    return NextResponse.json({ error: "Restaurant not found" }, { status: 404 });
  }

  if (effectiveStatus(restaurant) !== "ACTIVE") {
    return NextResponse.json(
      {
        error:
          "Support View is only available for ACTIVE restaurants. Approve or activate this restaurant first.",
      },
      { status: 409 },
    );
  }

  const [ownerStaff] = await db
    .select({
      accountId: staffMembers.accountId,
      name: staffMembers.name,
      role: staffMembers.role,
    })
    .from(staffMembers)
    .where(
      and(
        eq(staffMembers.restaurantId, restaurant.id),
        eq(staffMembers.role, "OWNER"),
        eq(staffMembers.isActive, true),
      ),
    )
    .limit(1);

  const [admin] = await db
    .select({ passwordHash: accounts.passwordHash })
    .from(accounts)
    .where(eq(accounts.id, session.account.id));

  const ownerAccountId = ownerStaff?.accountId || restaurant.ownerAccountId;

  await db.insert(auditLogs).values({
    actorAccountId: session.account.id,
    targetRestaurantId: restaurant.id,
    action: "SUPPORT_VIEW_START",
    metadata: JSON.stringify({
      restaurantName: restaurant.name,
      restaurantSlug: restaurant.slug,
      impersonatorName: session.account.fullName,
    }),
  });

  await setSessionCookie({
    sessionType: "ACCOUNT",
    accountId: ownerAccountId,
    restaurantId: restaurant.id,
    globalRole: "USER",
    restaurantRole: "OWNER",
    name: `${ownerStaff?.name || "Owner"} (Support View)`,
    impersonatedByAccountId: session.account.id,
    impersonatorName: session.account.fullName,
  }, admin.passwordHash);

  return NextResponse.json({ redirectTo: "/admin" });
}
