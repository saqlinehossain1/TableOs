import { and, desc, eq, sql } from "drizzle-orm";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import {
  AdminDashboard,
  type AdminRestaurantInfo,
  type AdminReviewItem,
  type StaffItem,
} from "@/components/admin-dashboard";
import { getDb } from "@/db";
import {
  payments,
  restaurants,
  restaurantTables,
  reviews,
  staffMembers,
} from "@/db/schema";
import { getVerifiedSession, resolveRedirectPath } from "@/lib/auth";
import { decryptText } from "@/lib/crypto";

export const metadata: Metadata = {
  title: "Owner Admin",
};

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const session = await getVerifiedSession();
  if (!session) {
    redirect("/login");
  }
  if (session.kind === "SUPER_ADMIN") {
    redirect("/super-admin");
  }
  if (session.restaurant.subscriptionStatus !== "ACTIVE") {
    redirect(resolveRedirectPath(session));
  }
  if (session.staff.role !== "OWNER" && session.staff.role !== "MANAGER") {
    redirect(resolveRedirectPath(session));
  }

  const db = getDb();
  const [restaurant] = await db
    .select({
      id: restaurants.id,
      name: restaurants.name,
      slug: restaurants.slug,
      phone: restaurants.phone,
      address: restaurants.address,
      accentColor: restaurants.accentColor,
      logoUrl: restaurants.logoUrl,
      wifiSsid: restaurants.wifiSsid,
      wifiPasswordEnc: restaurants.wifiPasswordEnc,
      googleReviewUrl: restaurants.googleReviewUrl,
      vatPercent: restaurants.vatPercent,
      subscriptionPlan: restaurants.subscriptionPlan,
      subscriptionStatus: restaurants.subscriptionStatus,
      maxTables: restaurants.maxTables,
    })
    .from(restaurants)
    .where(eq(restaurants.id, session.restaurant.id))
    .limit(1);

  if (!restaurant) {
    redirect("/login");
  }

  const [staffRows, reviewRows, paidStats] = await Promise.all([
    db
      .select({
        id: staffMembers.id,
        name: staffMembers.name,
        role: staffMembers.role,
        isActive: staffMembers.isActive,
        pinHash: staffMembers.pinHash,
        pinEncrypted: staffMembers.pinEncrypted,
        createdAt: staffMembers.createdAt,
      })
      .from(staffMembers)
      .where(eq(staffMembers.restaurantId, session.restaurant.id))
      .orderBy(desc(staffMembers.createdAt)),
    db
      .select({
        id: reviews.id,
        rating: reviews.rating,
        comment: reviews.comment,
        customerName: reviews.customerName,
        customerPhone: reviews.customerPhone,
        createdAt: reviews.createdAt,
        tableLabel: restaurantTables.tableLabel,
      })
      .from(reviews)
      .leftJoin(restaurantTables, eq(reviews.tableId, restaurantTables.id))
      .where(eq(reviews.restaurantId, session.restaurant.id))
      .orderBy(desc(reviews.createdAt))
      .limit(12),
    db
      .select({
        totalCollected: sql<string>`coalesce(sum(${payments.amount}), 0)::text`,
        paidCount: sql<number>`count(*)::int`,
      })
      .from(payments)
      .where(
        and(
          eq(payments.restaurantId, session.restaurant.id),
          eq(payments.status, "PAID"),
        ),
      ),
  ]);

  const serializedStaff: StaffItem[] = staffRows.map((row) => ({
    id: row.id,
    name: row.name,
    role: row.role,
    isActive: row.isActive,
    hasPin: Boolean(row.pinHash),
    pin: row.pinEncrypted ? decryptText(row.pinEncrypted) : null,
    createdAt: row.createdAt.toISOString(),
  }));

  const serializedReviews: AdminReviewItem[] = reviewRows.map((row) => ({
    id: row.id,
    rating: row.rating,
    comment: row.comment,
    customerName: row.customerName,
    customerPhone: row.customerPhone,
    tableLabel: row.tableLabel || "Table",
    createdAt: row.createdAt.toISOString(),
  }));

  const { wifiPasswordEnc, ...restaurantRest } = restaurant;
  const serializedRestaurant: AdminRestaurantInfo = {
    ...restaurantRest,
    wifiPassword: wifiPasswordEnc ? decryptText(wifiPasswordEnc) : null,
  };

  return (
    <AdminDashboard
      userName={session.staff.name}
      initialRestaurant={serializedRestaurant}
      initialStaff={serializedStaff}
      recentReviews={serializedReviews}
      collectedRevenue={Number(paidStats[0]?.totalCollected || 0)}
      paidPaymentsCount={paidStats[0]?.paidCount || 0}
      supportSession={
        session.supportSession
          ? { impersonatorName: session.supportSession.impersonatorName }
          : undefined
      }
    />
  );
}
