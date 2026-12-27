import { and, desc, eq, gte, ne, sql } from "drizzle-orm";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import {
  AdminDashboard,
  type AdminLiveFeedItem,
  type AdminOverviewMetrics,
  type AdminPopularDish,
  type AdminRestaurantInfo,
  type AdminReviewItem,
  type AdminTrendPoint,
  type StaffItem,
} from "@/components/admin-dashboard";
import { getDb } from "@/db";
import {
  orderItems,
  orders,
  payments,
  restaurants,
  restaurantTables,
  reviews,
  staffMembers,
  tableSessions,
  waiterCalls,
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

  const sevenDaysAgo = new Date();
  sevenDaysAgo.setHours(0, 0, 0, 0);
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);

  const [
    staffRows,
    reviewRows,
    paidStats,
    orderStatsRows,
    recentPaidRows,
    popularDishRows,
    recentOrderRows,
    recentCallRows,
  ] = await Promise.all([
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
      bucket.count += 1;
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
      title: `Order #${o.orderNumber} · ${o.tableLabel || "Table"}`,
      subtitle: `৳${Number(o.totalAmount || 0).toFixed(0)}`,
      status: o.status,
      createdAt: o.createdAt.toISOString(),
    })),
    ...recentCallRows.map((c) => ({
      id: `call-${c.id}`,
      kind: "CALL" as const,
      title: `${c.tableLabel || "Table"} · ${c.callType} Call`,
      subtitle: "Waiter assistance",
      status: c.status,
      createdAt: c.createdAt.toISOString(),
    })),
  ]
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 6);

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
      collectedRevenue={liveRevenue}
      paidPaymentsCount={paidStats[0]?.paidCount || 0}
      overviewMetrics={overviewMetrics}
      salesTrend={salesTrend}
      popularDishes={popularDishes}
      liveFeed={liveFeed}
      supportSession={
        session.supportSession
          ? { impersonatorName: session.supportSession.impersonatorName }
          : undefined
      }
    />
  );
}
