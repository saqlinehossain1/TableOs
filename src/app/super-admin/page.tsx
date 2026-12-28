import { and, desc, eq, not, sql } from "drizzle-orm";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import {
  SuperAdminDashboard,
  type SuperAdminAuditLogRow,
  type SuperAdminPlatformMetrics,
  type SuperAdminRestaurantRow,
} from "@/components/super-admin-dashboard";
import { getDb } from "@/db";
import {
  accounts,
  auditLogs,
  orders,
  payments,
  restaurants,
  staffMembers,
  subscriptionPayments,
} from "@/db/schema";
import { getVerifiedSession } from "@/lib/auth";
import { isDemo } from "@/lib/demo-restaurant";
import { effectiveStatus, PLANS } from "@/lib/plans";
import { toPlanPayment } from "@/lib/subscription";

export const metadata: Metadata = {
  title: "Super Admin",
};

export const dynamic = "force-dynamic";

export default async function SuperAdminPage() {
  const session = await getVerifiedSession();
  if (!session || session.kind !== "SUPER_ADMIN") {
    redirect("/login");
  }

  const db = getDb();
  const [rows, paidTotals, orderTotals, logRows, paymentRows] = await Promise.all([
    db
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
        isDemo: isDemo(restaurants.id),
      })
      .from(restaurants)
      .innerJoin(accounts, eq(restaurants.ownerAccountId, accounts.id))
      .leftJoin(staffMembers, eq(staffMembers.restaurantId, restaurants.id))
      .groupBy(restaurants.id, accounts.id)
      .orderBy(desc(restaurants.createdAt)),
    db
      .select({
        totalPaidSales: sql<string>`coalesce(sum(${payments.amount}), 0)::text`,
      })
      .from(payments)
      .where(and(eq(payments.status, "PAID"), not(isDemo(payments.restaurantId)))),
    db
      .select({
        totalOrdersCount: sql<number>`count(*)::int`,
      })
      .from(orders)
      .where(not(isDemo(orders.restaurantId))),
    db
      .select({
        id: auditLogs.id,
        action: auditLogs.action,
        metadata: auditLogs.metadata,
        createdAt: auditLogs.createdAt,
        actorName: accounts.fullName,
        targetRestaurantName: restaurants.name,
      })
      .from(auditLogs)
      .leftJoin(accounts, eq(auditLogs.actorAccountId, accounts.id))
      .leftJoin(restaurants, eq(auditLogs.targetRestaurantId, restaurants.id))
      .orderBy(desc(auditLogs.createdAt))
      .limit(15),
    db
      .select({
        payment: subscriptionPayments,
        restaurantName: restaurants.name,
      })
      .from(subscriptionPayments)
      .innerJoin(
        restaurants,
        eq(subscriptionPayments.restaurantId, restaurants.id),
      )
      .where(eq(subscriptionPayments.status, "PENDING"))
      .orderBy(subscriptionPayments.createdAt),
  ]);

  const serialized: SuperAdminRestaurantRow[] = rows.map((row) => {
    const subscriptionStatus = effectiveStatus(row);
    return {
      ...row,
      subscriptionStatus,
      planOver: subscriptionStatus !== row.subscriptionStatus,
      planEndsAt: row.planEndsAt?.toISOString() ?? null,
      createdAt: row.createdAt.toISOString(),
    };
  });

  const estimatedMrr = serialized
    .filter((r) => r.subscriptionStatus === "ACTIVE" && !r.isDemo)
    .reduce((sum, r) => sum + PLANS[r.subscriptionPlan].price, 0);

  const platformMetrics: SuperAdminPlatformMetrics = {
    estimatedMrr,
    totalPaidSales: Number(paidTotals[0]?.totalPaidSales || 0),
    totalOrdersCount: orderTotals[0]?.totalOrdersCount || 0,
  };

  const serializedLogs: SuperAdminAuditLogRow[] = logRows.map((log) => ({
    id: log.id,
    action: log.action,
    metadata: log.metadata,
    actorName: log.actorName || "Super Admin",
    targetRestaurantName: log.targetRestaurantName || null,
    createdAt: log.createdAt.toISOString(),
  }));

  return (
    <SuperAdminDashboard
      initialRestaurants={serialized}
      platformMetrics={platformMetrics}
      auditLogs={serializedLogs}
      payments={paymentRows.map(({ payment, restaurantName }) => ({
        ...toPlanPayment(payment),
        restaurantName,
      }))}
    />
  );
}
