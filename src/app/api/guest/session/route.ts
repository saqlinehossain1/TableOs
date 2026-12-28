import { and, asc, desc, eq, inArray, sql } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/db";
import {
  menuCategories,
  menuItems,
  orderItems,
  orders,
  payments,
  reviews,
  waiterCalls,
} from "@/db/schema";
import {
  calculateSessionBill,
  resolveGuestWifi,
} from "@/lib/guest-experience";
import { verifyActiveGuestSession } from "@/lib/table-session";
import { hasNul } from "@/lib/utils";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const slug = searchParams.get("slug") || "";
  const qrToken = searchParams.get("qrToken") || "";
  const sessionToken = searchParams.get("sessionToken") || "";

  if (!slug || !qrToken || !sessionToken || hasNul(slug, qrToken, sessionToken)) {
    return NextResponse.json(
      { error: "Missing session parameters" },
      { status: 400 },
    );
  }

  const verified = await verifyActiveGuestSession(slug, qrToken, sessionToken);
  if ("error" in verified) {
    return NextResponse.json(
      {
        error: verified.error,
        sessionClosed:
          "sessionClosed" in verified ? verified.sessionClosed : false,
      },
      { status: verified.status },
    );
  }

  const db = getDb();
  const sessionOrders = await db
    .select()
    .from(orders)
    .where(eq(orders.tableSessionId, verified.session.id))
    .orderBy(desc(orders.createdAt));

  const orderIds = sessionOrders.map((o) => o.id);
  const items =
    orderIds.length > 0
      ? await db
          .select()
          .from(orderItems)
          .where(inArray(orderItems.orderId, orderIds))
          .orderBy(asc(orderItems.id))
      : [];

  const itemsByOrder = new Map<string, typeof items>();
  for (const item of items) {
    const list = itemsByOrder.get(item.orderId) || [];
    list.push(item);
    itemsByOrder.set(item.orderId, list);
  }

  const [activeCalls, restaurantMenuItems, sessionPayments, existingReview] =
    await Promise.all([
      db
        .select({
          id: waiterCalls.id,
          callType: waiterCalls.callType,
          status: waiterCalls.status,
          createdAt: waiterCalls.createdAt,
        })
        .from(waiterCalls)
        .where(eq(waiterCalls.tableSessionId, verified.session.id))
        .orderBy(desc(waiterCalls.createdAt))
        .limit(5),
      db
        .select({
          id: menuItems.id,
          isAvailable: sql<boolean>`${menuItems.isAvailable} and ${menuCategories.isActive}`,
        })
        .from(menuItems)
        .innerJoin(menuCategories, eq(menuItems.categoryId, menuCategories.id))
        .where(eq(menuItems.restaurantId, verified.restaurant.id)),
      db
        .select({
          id: payments.id,
          method: payments.method,
          status: payments.status,
          amount: payments.amount,
          gatewayRef: payments.gatewayRef,
          paidAt: payments.paidAt,
          createdAt: payments.createdAt,
        })
        .from(payments)
        .where(
          and(
            eq(payments.tableSessionId, verified.session.id),
            eq(payments.restaurantId, verified.restaurant.id),
          ),
        )
        .orderBy(desc(payments.createdAt)),
      db
        .select({ id: reviews.id })
        .from(reviews)
        .where(eq(reviews.tableSessionId, verified.session.id))
        .limit(1),
    ]);

  const itemAvailability: Record<string, boolean> = {};
  for (const row of restaurantMenuItems) {
    itemAvailability[row.id] = row.isAvailable;
  }

  const bill = calculateSessionBill(sessionOrders, sessionPayments);
  const wifi = resolveGuestWifi(
    verified.session,
    verified.restaurant.wifiSsid,
    verified.restaurant.wifiPasswordEnc,
  );

  return NextResponse.json({
    session: {
      id: verified.session.id,
      status: verified.session.status,
      startedAt: verified.session.startedAt,
    },
    orders: sessionOrders.map((o) => ({
      ...o,
      items: itemsByOrder.get(o.id) || [],
    })),
    waiterCalls: activeCalls,
    itemAvailability,
    wifi,
    bill,
    payments: sessionPayments.map((p) => ({
      ...p,
      amount: Number(p.amount),
    })),
    reviewSubmitted: existingReview.length > 0,
    googleReviewUrl: verified.restaurant.googleReviewUrl || null,
  });
}
