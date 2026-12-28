import { desc, eq, sql } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { accounts, restaurants, staffMembers } from "@/db/schema";
import { getVerifiedSession } from "@/lib/auth";

export async function GET() {
  const session = await getVerifiedSession();
  if (!session || session.kind !== "SUPER_ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const db = getDb();
  const rows = await db
    .select({
      id: restaurants.id,
      name: restaurants.name,
      slug: restaurants.slug,
      phone: restaurants.phone,
      address: restaurants.address,
      subscriptionPlan: restaurants.subscriptionPlan,
      subscriptionStatus: restaurants.subscriptionStatus,
      maxTables: restaurants.maxTables,
      planEndsAt: restaurants.planEndsAt,
      createdAt: restaurants.createdAt,
      ownerName: accounts.fullName,
      ownerEmail: accounts.email,
      staffCount: sql<number>`count(${staffMembers.id})::int`,
    })
    .from(restaurants)
    .innerJoin(accounts, eq(restaurants.ownerAccountId, accounts.id))
    .leftJoin(staffMembers, eq(staffMembers.restaurantId, restaurants.id))
    .groupBy(restaurants.id, accounts.id)
    .orderBy(desc(restaurants.createdAt));

  return NextResponse.json({ restaurants: rows });
}
