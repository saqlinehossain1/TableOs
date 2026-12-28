import { and, eq, inArray, sql } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/db";
import {
  menuCategories,
  menuItems,
  menuItemVariants,
  orderItems,
  orderRequests,
  orders,
  restaurants,
} from "@/db/schema";
import { calculateOrderTotals } from "@/lib/order-pricing";
import { checkRateLimit } from "@/lib/rate-limit";
import { readJson } from "@/lib/read-json";
import {
  type DbTransaction,
  lockTableSession,
  SESSION_ENDED,
  verifyActiveGuestSession,
} from "@/lib/table-session";
import { getClientIp } from "@/lib/utils";
import { placeGuestOrderSchema } from "@/lib/validation";

/** One crore taka. Far above any real order, and below what a column can hold. */
const MAX_ORDER_TOTAL = 10_000_000;

/** The order that this request already became, when the phone sends it again. */
async function findSentOrder(
  db: DbTransaction | ReturnType<typeof getDb>,
  sessionId: string,
  requestId: string | undefined,
) {
  if (!requestId) return null;
  const [found] = await db
    .select({ order: orders })
    .from(orderRequests)
    .innerJoin(orders, eq(orderRequests.orderId, orders.id))
    .where(
      and(
        eq(orderRequests.tableSessionId, sessionId),
        eq(orderRequests.requestId, requestId),
      ),
    );
  if (!found) return null;
  const items = await db
    .select()
    .from(orderItems)
    .where(eq(orderItems.orderId, found.order.id));
  return { ...found.order, items };
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await readJson(request);
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const parsed = placeGuestOrderSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid order payload" },
      { status: 400 },
    );
  }

  const data = parsed.data;
  const verified = await verifyActiveGuestSession(
    data.slug,
    data.qrToken,
    data.sessionToken,
  );
  if ("error" in verified) {
    return NextResponse.json(
      {
        error: verified.error,
        sessionClosed: "sessionClosed" in verified ? verified.sessionClosed : false,
      },
      { status: verified.status },
    );
  }

  // Before anything that could refuse it, since the order is already in.
  const db = getDb();
  const sent = await findSentOrder(db, verified.session.id, data.requestId);
  if (sent) return NextResponse.json({ order: sent });

  const ip = getClientIp(request.headers);
  const rate = checkRateLimit(
    `guest-order:${verified.session.id}:${ip}`,
    5,
    3 * 60 * 1000,
  );
  if (!rate.allowed) {
    return NextResponse.json(
      {
        error: `Too many order submissions. Wait ${rate.retryAfterSeconds}s.`,
      },
      { status: 429 },
    );
  }

  const requestedItemIds = Array.from(
    new Set(data.items.map((item) => item.menuItemId)),
  );
  const requestedVariantIds = Array.from(
    new Set(
      data.items
        .map((item) => item.variantId)
        .filter((v): v is string => Boolean(v)),
    ),
  );

  const dbItems = await db
    .select({ item: menuItems, categoryIsActive: menuCategories.isActive })
    .from(menuItems)
    .innerJoin(menuCategories, eq(menuItems.categoryId, menuCategories.id))
    .where(
      and(
        eq(menuItems.restaurantId, verified.restaurant.id),
        inArray(menuItems.id, requestedItemIds),
      ),
    );
  const itemById = new Map(dbItems.map((row) => [row.item.id, row]));

  const dbVariants =
    requestedVariantIds.length > 0
      ? await db
          .select()
          .from(menuItemVariants)
          .where(
            and(
              eq(menuItemVariants.restaurantId, verified.restaurant.id),
              inArray(menuItemVariants.id, requestedVariantIds),
            ),
          )
      : [];
  const variantById = new Map(dbVariants.map((v) => [v.id, v]));

  const preparedLines: {
    menuItemId: string;
    nameSnapshot: string;
    variantNameSnapshot: string | null;
    unitPrice: number;
    quantity: number;
    specialInstructions: string;
  }[] = [];

  for (const line of data.items) {
    const found = itemById.get(line.menuItemId);
    if (!found) {
      return NextResponse.json(
        { error: "One or more selected menu items no longer exist." },
        { status: 400 },
      );
    }
    const { item: dbItem, categoryIsActive } = found;
    // A page opened earlier can still show a section that was hidden since.
    if (!dbItem.isAvailable || !categoryIsActive) {
      return NextResponse.json(
        { error: `"${dbItem.name}" is currently out of stock.` },
        { status: 409 },
      );
    }

    let unitPrice = Number(dbItem.price);
    let variantName: string | null = null;

    if (line.variantId) {
      const dbVariant = variantById.get(line.variantId);
      if (!dbVariant || dbVariant.menuItemId !== dbItem.id) {
        return NextResponse.json(
          { error: `Invalid portion/variant selected for "${dbItem.name}".` },
          { status: 400 },
        );
      }
      if (!dbVariant.isAvailable) {
        return NextResponse.json(
          { error: `"${dbItem.name} (${dbVariant.name})" is unavailable.` },
          { status: 409 },
        );
      }
      unitPrice += Number(dbVariant.priceDelta);
      variantName = dbVariant.name;
    }

    preparedLines.push({
      menuItemId: dbItem.id,
      nameSnapshot: dbItem.name,
      variantNameSnapshot: variantName,
      unitPrice,
      quantity: line.quantity,
      specialInstructions: line.specialInstructions,
    });
  }

  const vatPercent = Number(verified.restaurant.vatPercent) || 0;
  const totals = calculateOrderTotals(
    preparedLines.map((l) => ({ unitPrice: l.unitPrice, quantity: l.quantity })),
    vatPercent,
  );
  if (totals.totalAmount > MAX_ORDER_TOTAL) {
    return NextResponse.json(
      { error: "This order is too large. Please ask a waiter." },
      { status: 400 },
    );
  }

  const result = await db.transaction(async (tx) => {
    const session = await lockTableSession(
      tx,
      verified.session.id,
      verified.restaurant.id,
    );
    if (!session || session.status === "CLOSED") {
      return {
        error: SESSION_ENDED,
        status: 409 as const,
        sessionClosed: true,
      };
    }

    // Two copies can arrive together. The second one waited for the lock above.
    const same = await findSentOrder(tx, session.id, data.requestId);
    if (same) return { order: same, again: true };

    // Anti-spam guard: cap concurrent unconfirmed orders per table session.
    const [pending] = await tx
      .select({ count: sql<number>`count(*)::int` })
      .from(orders)
      .where(
        and(
          eq(orders.tableSessionId, session.id),
          eq(orders.status, "PENDING_CONFIRMATION"),
        ),
      );
    if (pending.count >= 3) {
      return {
        error:
          "You already have pending orders waiting for waiter confirmation. Please wait for your server.",
        status: 429 as const,
      };
    }

    // One order at a time per restaurant takes a number, so none is used twice.
    await tx
      .select({ id: restaurants.id })
      .from(restaurants)
      .where(eq(restaurants.id, verified.restaurant.id))
      .for("no key update");
    const [maxOrderRow] = await tx
      .select({
        maxNumber: sql<number>`coalesce(max(${orders.orderNumber}), 0)::int`,
      })
      .from(orders)
      .where(eq(orders.restaurantId, verified.restaurant.id));

    const nextOrderNumber = (maxOrderRow?.maxNumber || 0) + 1;

    const [insertedOrder] = await tx
      .insert(orders)
      .values({
        restaurantId: verified.restaurant.id,
        tableId: verified.table.id,
        tableSessionId: verified.session.id,
        orderNumber: nextOrderNumber,
        status: "PENDING_CONFIRMATION",
        notes: data.notes,
        subtotal: totals.subtotal.toFixed(2),
        taxAmount: totals.taxAmount.toFixed(2),
        totalAmount: totals.totalAmount.toFixed(2),
      })
      .returning();

    const insertedItems = await tx
      .insert(orderItems)
      .values(
        preparedLines.map((line) => ({
          orderId: insertedOrder.id,
          menuItemId: line.menuItemId,
          nameSnapshot: line.nameSnapshot,
          variantNameSnapshot: line.variantNameSnapshot,
          unitPriceSnapshot: line.unitPrice.toFixed(2),
          quantity: line.quantity,
          specialInstructions: line.specialInstructions,
        })),
      )
      .returning();

    if (data.requestId) {
      await tx.insert(orderRequests).values({
        tableSessionId: session.id,
        requestId: data.requestId,
        orderId: insertedOrder.id,
      });
    }

    return { order: { ...insertedOrder, items: insertedItems }, again: false };
  });

  if ("error" in result) {
    const { status, ...body } = result;
    return NextResponse.json(body, { status });
  }

  return NextResponse.json(
    { order: result.order },
    { status: result.again ? 200 : 201 },
  );
}
