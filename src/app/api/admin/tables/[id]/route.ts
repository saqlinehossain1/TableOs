import { and, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { restaurantTables } from "@/db/schema";
import { requireActiveRestaurantAdmin } from "@/lib/admin-guard";
import { generateTableQrToken } from "@/lib/tokens";
import { updateTableSchema } from "@/lib/validation";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireActiveRestaurantAdmin();
  if ("errorResponse" in auth) return auth.errorResponse;

  const { id } = await context.params;
  let body: unknown;
  try {
    body = await request.json();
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
  const [updated] = await db
    .update(restaurantTables)
    .set({
      ...(d.tableLabel !== undefined ? { tableLabel: d.tableLabel } : {}),
      ...(d.capacity !== undefined ? { capacity: d.capacity } : {}),
      ...(d.posX !== undefined ? { posX: d.posX } : {}),
      ...(d.posY !== undefined ? { posY: d.posY } : {}),
      ...(d.tableType !== undefined ? { tableType: d.tableType } : {}),
      ...(d.shape !== undefined ? { shape: d.shape } : {}),
      ...(d.isReserved !== undefined ? { isReserved: d.isReserved } : {}),
      ...(d.isActive !== undefined ? { isActive: d.isActive } : {}),
      ...(d.regenerateQr ? { qrToken: generateTableQrToken() } : {}),
    })
    .where(
      and(
        eq(restaurantTables.id, id),
        eq(restaurantTables.restaurantId, auth.session.restaurant.id),
      ),
    )
    .returning();

  if (!updated) {
    return NextResponse.json({ error: "Table not found" }, { status: 404 });
  }

  return NextResponse.json({ table: updated });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireActiveRestaurantAdmin();
  if ("errorResponse" in auth) return auth.errorResponse;

  const { id } = await context.params;
  const db = getDb();

  const deleted = await db
    .delete(restaurantTables)
    .where(
      and(
        eq(restaurantTables.id, id),
        eq(restaurantTables.restaurantId, auth.session.restaurant.id),
      ),
    )
    .returning({ id: restaurantTables.id });

  if (deleted.length === 0) {
    return NextResponse.json({ error: "Table not found" }, { status: 404 });
  }

  return NextResponse.json({ ok: true });
}
