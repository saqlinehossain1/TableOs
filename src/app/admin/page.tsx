import { and, desc, eq, gte, ne, sql } from "drizzle-orm";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import {
  AdminDashboard,
  type AdminLiveFeedItem,
  type AdminOverviewMetrics,
  type AdminPopularDish,
  type AdminTrendPoint,
} from "@/components/admin-dashboard";
import { getDb } from "@/db";
import {
  orderItems,
  orders,
  payments,
  restaurants,
  restaurantTables,
  tableSessions,
  waiterCalls,
} from "@/db/schema";
import { getVerifiedSession, resolveRedirectPath } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Overview",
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
    .select({ id: restaurants.id })
    .from(restaurants)
    .where(eq(restaurants.id, session.restaurant.id))
    .limit(1);

  if (!restaurant) {
    redirect("/login");
  }

  const sevenDaysAgo = new Date();
  sevenDaysAgo.setHours(0, 0, 0, 0);
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);

  const [
    paidStats,
    orderStatsRows,
    recentPaidRows,
    popularDishRows,
    recentOrderRows,
    recentCallRows,
  ] = await Promise.all([
    db
      .select({
        totalCollected: sql<string>`coalesce(sum(${payments.amount}), 0)::text`,
        paidCount: sql<number>`count(*) filter (where ${payments.amount} > 0)::int`,
      })
      .from(payments)
      .where(
        and(
          eq(payments.restaurantId, session.restaurant.id),
          eq(payments.status, "PAID"),
        ),
      ),
    db
      .select({
        totalOrders: sql<number>`count(*) filter (where ${orders.status} <> 'CANCELLED')::int`,
        pendingOrders: sql<number>`count(*) filter (where ${orders.status} in ('PENDING_CONFIRMATION', 'CONFIRMED', 'PREPARING', 'READY') and ${tableSessions.status} <> 'CLOSED')::int`,
        totalOrderAmount: sql<string>`coalesce(sum(${orders.totalAmount}) filter (where ${orders.status} <> 'CANCELLED'), 0)::text`,
      })
      .from(orders)
      .innerJoin(tableSessions, eq(orders.tableSessionId, tableSessions.id))
      .where(eq(orders.restaurantId, session.restaurant.id)),
    db
      .select({
        amount: payments.amount,
        paidAt: payments.paidAt,
        createdAt: payments.createdAt,
      })
      .from(payments)
      .where(
        and(
          eq(payments.restaurantId, session.restaurant.id),
          eq(payments.status, "PAID"),
          gte(payments.createdAt, sevenDaysAgo),
        ),
      ),
    db
      .select({
        name: orderItems.nameSnapshot,
        quantity: sql<number>`coalesce(sum(${orderItems.quantity}), 0)::int`,
        revenue: sql<string>`coalesce(sum(${orderItems.unitPriceSnapshot} * ${orderItems.quantity}), 0)::text`,
      })
      .from(orderItems)
      .innerJoin(orders, eq(orderItems.orderId, orders.id))
      .where(
        and(
          eq(orders.restaurantId, session.restaurant.id),
          ne(orders.status, "CANCELLED"),
        ),
      )
      .groupBy(orderItems.nameSnapshot)
      .orderBy(desc(sql`sum(${orderItems.quantity})`))
      .limit(5),
    db
      .select({
        id: orders.id,
        orderNumber: orders.orderNumber,
        status: orders.status,
        totalAmount: orders.totalAmount,
        createdAt: orders.createdAt,
        tableLabel: restaurantTables.tableLabel,
      })
      .from(orders)
      .leftJoin(restaurantTables, eq(orders.tableId, restaurantTables.id))
      .where(eq(orders.restaurantId, session.restaurant.id))
      .orderBy(desc(orders.createdAt))
      .limit(5),
    db
      .select({
        id: waiterCalls.id,
        callType: waiterCalls.callType,
        status: waiterCalls.status,
        createdAt: waiterCalls.createdAt,
        tableLabel: restaurantTables.tableLabel,
      })
      .from(waiterCalls)
      .leftJoin(restaurantTables, eq(waiterCalls.tableId, restaurantTables.id))
      .where(eq(waiterCalls.restaurantId, session.restaurant.id))
      .orderBy(desc(waiterCalls.createdAt))
      .limit(4),
  ]);

  const totalOrdersCount = orderStatsRows[0]?.totalOrders || 0;
  const totalOrdersValue = Number(orderStatsRows[0]?.totalOrderAmount || 0);
  const liveRevenue = Number(paidStats[0]?.totalCollected || 0);

  const overviewMetrics: AdminOverviewMetrics = {
    totalOrders: totalOrdersCount,
    pendingOrders: orderStatsRows[0]?.pendingOrders || 0,
    liveRevenue,
    avgOrderValue:
      totalOrdersCount > 0 ? Math.round(totalOrdersValue / totalOrdersCount) : 0,
  };

  // Build 7-day sales trend buckets
  const trendMap = new Map<string, { label: string; total: number; count: number }>();
  for (let i = 0; i < 7; i++) {
    const d = new Date(sevenDaysAgo);
    d.setDate(sevenDaysAgo.getDate() + i);
    const key = d.toISOString().slice(0, 10);
    const label = d.toLocaleDateString("en-US", { weekday: "short" });
    trendMap.set(key, { label, total: 0, count: 0 });
  }
  for (const row of recentPaidRows) {
    const dt = row.paidAt || row.createdAt;
    const key = dt.toISOString().slice(0, 10);
    const bucket = trendMap.get(key);
    if (bucket) {
      bucket.total += Number(row.amount || 0);
      bucket.count += Number(row.amount) > 0 ? 1 : 0;
    }
  }
  const salesTrend: AdminTrendPoint[] = Array.from(trendMap.entries()).map(
    ([dateKey, v]) => ({
      dateKey,
      label: v.label,
      total: Math.round(v.total),
      count: v.count,
    }),
  );

  const popularDishes: AdminPopularDish[] = popularDishRows.map((d) => ({
    name: d.name,
    quantity: d.quantity,
    revenue: Math.round(Number(d.revenue || 0)),
  }));

  const liveFeed: AdminLiveFeedItem[] = [
    ...recentOrderRows.map((o) => ({
      id: `order-${o.id}`,
      kind: "ORDER" as const,
      tableLabel: o.tableLabel || "Table",
      orderNumber: o.orderNumber,
      amount: Number(o.totalAmount || 0),
      status: o.status,
      createdAt: o.createdAt.toISOString(),
    })),
    ...recentCallRows.map((c) => ({
      id: `call-${c.id}`,
      kind: "CALL" as const,
      tableLabel: c.tableLabel || "Table",
      callType: c.callType,
      status: c.status,
      createdAt: c.createdAt.toISOString(),
    })),
  ]
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 6);

  return (
    <AdminDashboard
      paidPaymentsCount={paidStats[0]?.paidCount || 0}
      overviewMetrics={overviewMetrics}
      salesTrend={salesTrend}
      popularDishes={popularDishes}
      liveFeed={liveFeed}
    />
  );
}
