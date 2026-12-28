import { and, asc, desc, eq, getTableColumns, inArray } from "drizzle-orm";
import type { Metadata, Viewport } from "next";
import {
  CustomerMenu,
  type GuestCategory,
  type GuestMenuItem,
  type GuestOrder,
} from "@/components/customer-menu";
import { PlainPage } from "@/components/plain-page";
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
import { menuPhotoUrl } from "@/lib/photos";
import { resolveOrCreateTableSession } from "@/lib/table-session";
import { hasNul } from "@/lib/utils";

export const dynamic = "force-dynamic";

// Lets the bottom bar reach the edge and pad itself past the home indicator.
export const viewport: Viewport = { viewportFit: "cover" };

/** The guest has not picked a language yet, so both are shown. */
export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string; qrToken: string }>;
}): Promise<Metadata> {
  const { slug, qrToken } = await params;
  if (hasNul(slug, qrToken)) return { title: "Table Menu" };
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
  searchParams,
}: {
  params: Promise<{ slug: string; qrToken: string }>;
  searchParams: Promise<{ visit?: string | string[] }>;
}) {
  const { slug, qrToken } = await params;
  const { visit } = await searchParams;
  const resolved = await resolveOrCreateTableSession(
    slug,
    qrToken,
    typeof visit === "string" ? visit : undefined,
  );

  if (resolved.status === "RESTAURANT_UNAVAILABLE") {
    return (
      <PlainPage
        title="This menu is not open right now"
        text="Ask a waiter for help with your order."
        titleBn="মেনুটি এখন বন্ধ আছে"
        textBn="অর্ডারের জন্য ওয়েটারের সাহায্য নিন।"
      />
    );
  }

  if (resolved.status === "INVALID_QR") {
    return (
      <PlainPage
        title="This QR code no longer works"
        text="Scan the code that is on your table now, or ask a waiter."
        titleBn="এই QR কোডটি আর কাজ করে না"
        textBn="টেবিলে এখন যে কোডটি আছে সেটা স্ক্যান করুন, অথবা ওয়েটারকে বলুন।"
      />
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
        .select({ ...getTableColumns(menuItems), imageUrl: menuPhotoUrl })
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
    session,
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
