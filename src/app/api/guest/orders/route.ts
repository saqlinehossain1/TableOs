import { and, eq, inArray, sql } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/db";
import {
  menuItems,
  menuItemVariants,
  orderItems,
  orders,
} from "@/db/schema";
import { calculateOrderTotals } from "@/lib/order-pricing";
import { checkRateLimit } from "@/lib/rate-limit";
import { verifyActiveGuestSession } from "@/lib/table-session";
import { getClientIp } from "@/lib/utils";
import { placeGuestOrderSchema } from "@/lib/validation";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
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

  const db = getDb();

  // Anti-spam guard: cap concurrent unconfirmed orders per table session.
  const [pendingCountRow] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(orders)
    .where(
      and(
        eq(orders.tableSessionId, verified.session.id),
        eq(orders.status, "PENDING_CONFIRMATION"),
      ),
    );

  if ((pendingCountRow?.count || 0) >= 3) {
    return NextResponse.json(
      {
        error:
          "You already have pending orders waiting for waiter confirmation. Please wait for your server.",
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
    .select()
    .from(menuItems)
    .where(
      and(
        eq(menuItems.restaurantId, verified.restaurant.id),
        inArray(menuItems.id, requestedItemIds),
      ),
    );
  const itemById = new Map(dbItems.map((item) => [item.id, item]));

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
    const dbItem = itemById.get(line.menuItemId);
    if (!dbItem) {
      return NextResponse.json(
        { error: "One or more selected menu items no longer exist." },
        { status: 400 },
      );
    }
    if (!dbItem.isAvailable) {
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

  const createdOrder = await db.transaction(async (tx) => {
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

    return {
      ...insertedOrder,
      items: insertedItems,
    };
  });

  return NextResponse.json({ order: createdOrder }, { status: 201 });
}
