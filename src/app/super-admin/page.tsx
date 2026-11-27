import { desc, eq, sql } from "drizzle-orm";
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
} from "@/db/schema";
import { getVerifiedSession } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Super Admin",
};

export const dynamic = "force-dynamic";

const PLAN_MRR: Record<string, number> = {
  TRIAL: 0,
  BASIC: 1500,
  PRO: 3500,
};

export default async function SuperAdminPage() {
  const session = await getVerifiedSession();
  if (!session || session.kind !== "SUPER_ADMIN") {
    redirect("/login");
  }

  const db = getDb();
  const [rows, paidTotals, orderTotals, logRows] = await Promise.all([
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
        createdAt: restaurants.createdAt,
        ownerName: accounts.fullName,
        ownerEmail: accounts.email,
        staffCount: sql<number>`count(${staffMembers.id})::int`,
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
      .where(eq(payments.status, "PAID")),
    db
      .select({
        totalOrdersCount: sql<number>`count(*)::int`,
      })
      .from(orders),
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
  ]);

  const serialized: SuperAdminRestaurantRow[] = rows.map((row) => ({
    ...row,
    createdAt: row.createdAt.toISOString(),
  }));

  const estimatedMrr = rows
    .filter((r) => r.subscriptionStatus === "ACTIVE")
    .reduce((sum, r) => sum + (PLAN_MRR[r.subscriptionPlan] || 0), 0);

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
      adminName={session.account.fullName}
      initialRestaurants={serialized}
      platformMetrics={platformMetrics}
      auditLogs={serializedLogs}
    />
  );
}
