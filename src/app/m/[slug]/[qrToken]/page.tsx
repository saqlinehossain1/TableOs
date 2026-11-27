import { and, asc, desc, eq, inArray } from "drizzle-orm";
import { XCircle } from "lucide-react";
import type { Metadata } from "next";
import {
  CustomerMenu,
  type GuestCategory,
  type GuestMenuItem,
  type GuestOrder,
} from "@/components/customer-menu";
import { getDb } from "@/db";
import {
  menuCategories,
  menuItems,
  menuItemVariants,
  orderItems,
  orders,
  payments,
  restaurants,
  restaurantTables,
  reviews,
} from "@/db/schema";
import {
  calculateSessionBill,
  resolveGuestWifi,
} from "@/lib/guest-experience";
import { resolveOrCreateTableSession } from "@/lib/table-session";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string; qrToken: string }>;
}): Promise<Metadata> {
  const { slug, qrToken } = await params;
  const db = getDb();
  const [match] = await db
    .select({
      restaurantName: restaurants.name,
      tableLabel: restaurantTables.tableLabel,
    })
    .from(restaurants)
    .leftJoin(
      restaurantTables,
      and(
        eq(restaurantTables.restaurantId, restaurants.id),
        eq(restaurantTables.qrToken, qrToken),
      ),
    )
    .where(eq(restaurants.slug, slug))
    .limit(1);

  if (!match) {
    return { title: "Table Menu" };
  }
  return {
    title: match.tableLabel
      ? `${match.tableLabel} · ${match.restaurantName}`
      : match.restaurantName,
  };
}

export default async function CustomerQrMenuPage({
  params,
}: {
  params: Promise<{ slug: string; qrToken: string }>;
}) {
  const { slug, qrToken } = await params;
  const resolved = await resolveOrCreateTableSession(slug, qrToken);

  if (resolved.status === "RESTAURANT_UNAVAILABLE") {
    return (
      <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-5 py-10 text-center">
        <div className="rounded-2xl border border-zinc-200 bg-white p-8 shadow-xs">
          <XCircle className="mx-auto h-10 w-10 text-rose-500" />
          <h1 className="mt-4 text-lg font-bold text-zinc-900">
            Menu Currently Unavailable
          </h1>
          <p className="mt-2 text-sm text-zinc-600">
            This restaurant menu is inactive or unavailable right now. Please ask
            your server for assistance.
          </p>
        </div>
      </main>
    );
  }

  if (resolved.status === "INVALID_QR") {
    return (
      <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-5 py-10 text-center">
        <div className="rounded-2xl border border-zinc-200 bg-white p-8 shadow-xs">
          <XCircle className="mx-auto h-10 w-10 text-amber-500" />
          <h1 className="mt-4 text-lg font-bold text-zinc-900">
            Invalid or Expired Table QR
          </h1>
          <p className="mt-2 text-sm text-zinc-600">
            This QR code is no longer active. Please scan the updated code on
            your table or call a waiter.
          </p>
        </div>
      </main>
    );
  }

  const { restaurant, table, session } = resolved;
  const db = getDb();

  const [categories, items, variants, sessionOrders, sessionPayments, sessionReview] =
    await Promise.all([
      db
        .select()
        .from(menuCategories)
        .where(
          and(
            eq(menuCategories.restaurantId, restaurant.id),
            eq(menuCategories.isActive, true),
          ),
        )
        .orderBy(asc(menuCategories.sortOrder), asc(menuCategories.createdAt)),
      db
        .select()
        .from(menuItems)
        .where(eq(menuItems.restaurantId, restaurant.id))
        .orderBy(asc(menuItems.sortOrder), asc(menuItems.createdAt)),
      db
        .select()
        .from(menuItemVariants)
        .where(eq(menuItemVariants.restaurantId, restaurant.id))
        .orderBy(asc(menuItemVariants.sortOrder)),
      db
        .select()
        .from(orders)
        .where(eq(orders.tableSessionId, session.id))
        .orderBy(desc(orders.createdAt)),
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
            eq(payments.tableSessionId, session.id),
            eq(payments.restaurantId, restaurant.id),
          ),
        )
        .orderBy(desc(payments.createdAt)),
      db
        .select({ id: reviews.id })
        .from(reviews)
        .where(eq(reviews.tableSessionId, session.id))
        .limit(1),
    ]);

  const activeCategoryIds = new Set(categories.map((c) => c.id));
  const variantsByItem = new Map<string, typeof variants>();
  for (const v of variants) {
    const list = variantsByItem.get(v.menuItemId) || [];
    list.push(v);
    variantsByItem.set(v.menuItemId, list);
  }

  const orderIds = sessionOrders.map((o) => o.id);
  const existingOrderItems =
    orderIds.length > 0
      ? await db
          .select()
          .from(orderItems)
          .where(inArray(orderItems.orderId, orderIds))
          .orderBy(asc(orderItems.id))
      : [];

  const orderItemsMap = new Map<string, typeof existingOrderItems>();
  for (const line of existingOrderItems) {
    const list = orderItemsMap.get(line.orderId) || [];
    list.push(line);
    orderItemsMap.set(line.orderId, list);
  }

  const guestCategories: GuestCategory[] = categories.map((c) => ({
    id: c.id,
    name: c.name,
  }));

  const guestItems: GuestMenuItem[] = items
    .filter((i) => activeCategoryIds.has(i.categoryId))
    .map((i) => ({
      id: i.id,
      categoryId: i.categoryId,
      name: i.name,
      description: i.description,
      ingredients: i.ingredients,
      allergens: i.allergens,
      tags: i.tags,
      price: Number(i.price),
      imageUrl: i.imageUrl,
      isAvailable: i.isAvailable,
      defaultPrepMins: i.defaultPrepMins,
      variants: (variantsByItem.get(i.id) || []).map((v) => ({
        id: v.id,
        name: v.name,
        priceDelta: Number(v.priceDelta),
        isAvailable: v.isAvailable,
      })),
    }));

  const guestOrders: GuestOrder[] = sessionOrders.map((o) => ({
    id: o.id,
    orderNumber: o.orderNumber,
    status: o.status,
    estimatedPrepMins: o.estimatedPrepMins,
    notes: o.notes,
    subtotal: o.subtotal,
    taxAmount: o.taxAmount,
    totalAmount: o.totalAmount,
    createdAt: o.createdAt.toISOString(),
    items: (orderItemsMap.get(o.id) || []).map((l) => ({
      id: l.id,
      nameSnapshot: l.nameSnapshot,
      variantNameSnapshot: l.variantNameSnapshot,
      unitPriceSnapshot: l.unitPriceSnapshot,
      quantity: l.quantity,
      specialInstructions: l.specialInstructions,
    })),
  }));

  const initialBill = calculateSessionBill(sessionOrders, sessionPayments);
  const initialWifi = resolveGuestWifi(
    session.status,
    restaurant.wifiSsid,
    restaurant.wifiPasswordEnc,
  );

  return (
    <CustomerMenu
      restaurant={{
        name: restaurant.name,
        slug: restaurant.slug,
        accentColor: restaurant.accentColor,
        logoUrl: restaurant.logoUrl || null,
        vatPercent: Number(restaurant.vatPercent) || 0,
        googleReviewUrl: restaurant.googleReviewUrl || null,
      }}
      table={{
        tableLabel: table.tableLabel,
        capacity: table.capacity,
        qrToken: table.qrToken,
        tableType: table.tableType === "VIP" ? "VIP" : "REGULAR",
        isReserved: table.isReserved,
      }}
      session={{
        id: session.id,
        sessionToken: session.sessionToken,
        status: session.status,
      }}
      categories={guestCategories}
      items={guestItems}
      initialOrders={guestOrders}
      initialWifi={initialWifi}
      initialBill={initialBill}
      initialPayments={sessionPayments.map((p) => ({
        id: p.id,
        method: p.method,
        status: p.status,
        amount: Number(p.amount),
        gatewayRef: p.gatewayRef,
        createdAt: p.createdAt.toISOString(),
      }))}
      initialReviewSubmitted={sessionReview.length > 0}
    />
  );
}
