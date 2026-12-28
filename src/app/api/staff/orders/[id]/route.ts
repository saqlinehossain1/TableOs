import { and, eq, isNull, sql } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/db";
import { orders, tableSessions } from "@/db/schema";
import {
  canRolePerformOrderAction,
  canTransitionOrderStatus,
} from "@/lib/order-workflow";
import { readJson } from "@/lib/read-json";
import { requireActiveRestaurantStaff } from "@/lib/staff-guard";
import { lockTableSession } from "@/lib/table-session";
import { staffOrderActionSchema } from "@/lib/validation";

const uuidSchema = z.string().uuid();

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireActiveRestaurantStaff([
    "OWNER",
    "MANAGER",
    "WAITER",
    "KITCHEN",
  ]);
  if ("errorResponse" in auth) return auth.errorResponse;

  const { id } = await context.params;
  if (!uuidSchema.safeParse(id).success) {
    return NextResponse.json({ error: "Invalid order id" }, { status: 400 });
  }

  let body: unknown;
  try {
    body = await readJson(request);
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const parsed = staffOrderActionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid order action" },
      { status: 400 },
    );
  }

  const targetStatus = parsed.data.status;
  if (!canRolePerformOrderAction(auth.session.staff.role, targetStatus)) {
    return NextResponse.json(
      { error: "Your role cannot perform this order action" },
      { status: 403 },
    );
  }

  const db = getDb();
  const restaurantId = auth.session.restaurant.id;

  const result = await db.transaction(async (tx) => {
    const thisOrder = and(
      eq(orders.id, id),
      eq(orders.restaurantId, restaurantId),
    );
    const [found] = await tx
      .select({ sessionId: orders.tableSessionId })
      .from(orders)
      .where(thisOrder);
    if (!found) {
      return { error: "Order not found", status: 404 as const };
    }

    // Read again under the lock: someone may have just changed this order.
    await lockTableSession(tx, found.sessionId, restaurantId);
    const [existing] = await tx.select().from(orders).where(thisOrder);
    if (!existing) {
      return { error: "Order not found", status: 404 as const };
    }

    if (!canTransitionOrderStatus(existing.status, targetStatus)) {
      return {
        error: `Cannot change order from ${existing.status} to ${targetStatus}`,
        status: 409 as const,
      };
    }

    const now = new Date();
    const updateValues: Partial<typeof orders.$inferInsert> = {
      status: targetStatus,
    };

    if (targetStatus === "CONFIRMED") {
      updateValues.confirmedByStaffId = auth.session.staff.id;
      updateValues.confirmedAt = now;
      updateValues.estimatedPrepMins =
        parsed.data.estimatedPrepMins ?? existing.estimatedPrepMins ?? 15;

      // Staff confirmation unlocks/verifies the table dining session.
      await tx
        .update(tableSessions)
        .set({
          // A guest who already asked for the bill keeps that status.
          status: sql`case when ${tableSessions.status} = 'OPEN_UNVERIFIED'
            then 'CONFIRMED_ACTIVE' else ${tableSessions.status} end`,
          confirmedByStaffId: auth.session.staff.id,
        })
        .where(
          and(
            eq(tableSessions.id, existing.tableSessionId),
            eq(tableSessions.restaurantId, restaurantId),
            isNull(tableSessions.confirmedByStaffId),
          ),
        );
    } else if (targetStatus === "READY") {
      updateValues.readyAt = now;
    }

    const [updated] = await tx
      .update(orders)
      .set(updateValues)
      .where(thisOrder)
      .returning();

    return { order: updated };
  });

  if ("error" in result) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }

  return NextResponse.json({ order: result.order });
}
