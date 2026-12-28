import { and, eq, exists, ne } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { orders, restaurantTables, reviews, tableSessions } from "@/db/schema";
import { requireActiveRestaurantAdmin } from "@/lib/admin-guard";
import { readJson } from "@/lib/read-json";
import { lockTableLimit } from "@/lib/subscription";
import type { DbTransaction } from "@/lib/table-session";
import { generateTableQrToken } from "@/lib/tokens";
import { isUuid } from "@/lib/utils";
import { updateTableSchema } from "@/lib/validation";

/** Holds the table, so no order can arrive between a check and the change. */
async function lockTable(tx: DbTransaction, id: string, restaurantId: string) {
  const [table] = await tx
    .select()
    .from(restaurantTables)
    .where(
      and(
        eq(restaurantTables.id, id),
        eq(restaurantTables.restaurantId, restaurantId),
      ),
    )
    .for("update");
  return table;
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireActiveRestaurantAdmin();
  if ("errorResponse" in auth) return auth.errorResponse;

  const { id } = await context.params;
  if (!isUuid(id)) {
    return NextResponse.json({ error: "Table not found" }, { status: 404 });
  }
  let body: unknown;
  try {
    body = await readJson(request);
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const parsed = updateTableSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid input" },
      { status: 400 },
    );
  }

  const d = parsed.data;
  const db = getDb();
  const restaurantId = auth.session.restaurant.id;
  const result = await db.transaction(async (tx) => {
    // Before the table: an order takes these two locks in the same order.
    const maxTables = d.isActive ? await lockTableLimit(tx, restaurantId) : 0;
    const table = await lockTable(tx, id, restaurantId);
    if (!table) return { error: "Table not found", status: 404 as const };

    if (d.isActive === false && table.isActive) {
      // Turned off, the table leaves the waiter's screen with its open bill.
      const [busy] = await tx
        .select({ id: tableSessions.id })
        .from(tableSessions)
        .where(
          and(
            eq(tableSessions.tableId, id),
            ne(tableSessions.status, "CLOSED"),
            exists(
              tx
                .select({ id: orders.id })
                .from(orders)
                .where(eq(orders.tableSessionId, tableSessions.id)),
            ),
          ),
        )
        .limit(1);
      if (busy) {
        return { error: "Guests are still at this table.", status: 409 as const };
      }
    }
    if (d.isActive && !table.isActive) {
      const active = await tx.$count(
        restaurantTables,
        and(
          eq(restaurantTables.restaurantId, restaurantId),
          eq(restaurantTables.isActive, true),
        ),
      );
      if (active >= maxTables) {
        return { error: "Plan limit reached.", status: 403 as const };
      }
    }

    const [updated] = await tx
      .update(restaurantTables)
      .set({
        ...(d.tableLabel !== undefined ? { tableLabel: d.tableLabel } : {}),
        ...(d.capacity !== undefined ? { capacity: d.capacity } : {}),
        ...(d.posX !== undefined ? { posX: d.posX } : {}),
        ...(d.posY !== undefined ? { posY: d.posY } : {}),
        ...(d.tableType !== undefined ? { tableType: d.tableType } : {}),
        ...(d.shape !== undefined ? { shape: d.shape } : {}),
        ...(d.isReserved !== undefined ? { isReserved: d.isReserved } : {}),
        isActive: d.isActive ?? table.isActive,
        ...(d.regenerateQr ? { qrToken: generateTableQrToken() } : {}),
      })
      .where(
        and(
          eq(restaurantTables.id, id),
          eq(restaurantTables.restaurantId, auth.session.restaurant.id),
        ),
      )
      .returning();
    return { table: updated };
  });

  if ("error" in result) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }
  return NextResponse.json({ table: result.table });
}

/** Only a table without any orders can go, because its sales would go with it. */
export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireActiveRestaurantAdmin();
  if ("errorResponse" in auth) return auth.errorResponse;
  if (auth.session.staff.role !== "OWNER") {
    return NextResponse.json(
      { error: "Only the owner can delete a table." },
      { status: 403 },
    );
  }

  const { id } = await context.params;
  if (!isUuid(id)) {
    return NextResponse.json({ error: "Table not found" }, { status: 404 });
  }
  const result = await getDb().transaction(async (tx) => {
    const table = await lockTable(tx, id, auth.session.restaurant.id);
    if (!table) return { error: "Table not found", status: 404 as const };

    const [[order], [review]] = await Promise.all([
      tx.select({ id: orders.id }).from(orders).where(eq(orders.tableId, id)).limit(1),
      tx.select({ id: reviews.id }).from(reviews).where(eq(reviews.tableId, id)).limit(1),
    ]);
    if (order || review) {
      return {
        error: "This table has orders or reviews. Turn it off instead.",
        status: 409 as const,
      };
    }
    await tx.delete(restaurantTables).where(eq(restaurantTables.id, id));
    return { ok: true };
  });

  if ("error" in result) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }
  return NextResponse.json({ ok: true });
}
