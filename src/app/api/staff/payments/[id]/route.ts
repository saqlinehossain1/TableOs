import { and, eq, ne } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/db";
import { payments, waiterCalls } from "@/db/schema";
import { requireActiveRestaurantStaff } from "@/lib/staff-guard";
import { closeTableSessionInTx } from "@/lib/table-session";
import { staffPaymentActionSchema } from "@/lib/validation";

const uuidSchema = z.string().uuid();

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireActiveRestaurantStaff(["OWNER", "MANAGER", "WAITER"]);
  if ("errorResponse" in auth) return auth.errorResponse;

  const { id } = await context.params;
  if (!uuidSchema.safeParse(id).success) {
    return NextResponse.json({ error: "Invalid payment id" }, { status: 400 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const parsed = staffPaymentActionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid payment action" },
      { status: 400 },
    );
  }

  const db = getDb();
  const restaurantId = auth.session.restaurant.id;

  const result = await db.transaction(async (tx) => {
    const [existing] = await tx
      .select()
      .from(payments)
      .where(and(eq(payments.id, id), eq(payments.restaurantId, restaurantId)))
      .limit(1);

    if (!existing) {
      return { error: "Payment record not found", status: 404 as const };
    }

    if (existing.status !== "REQUESTED") {
      return {
        error: `Payment is already ${existing.status}`,
        status: 409 as const,
      };
    }

    const now = new Date();
    const [updatedPayment] = await tx
      .update(payments)
      .set({
        status: parsed.data.status,
        confirmedByStaffId: auth.session.staff.id,
        paidAt: parsed.data.status === "PAID" ? now : null,
      })
      .where(and(eq(payments.id, id), eq(payments.restaurantId, restaurantId)))
      .returning();

    if (parsed.data.status === "PAID") {
      await tx
        .update(waiterCalls)
        .set({
          status: "RESOLVED",
          resolvedByStaffId: auth.session.staff.id,
          resolvedAt: now,
        })
        .where(
          and(
            eq(waiterCalls.tableSessionId, existing.tableSessionId),
            eq(waiterCalls.restaurantId, restaurantId),
            eq(waiterCalls.callType, "BILL"),
            ne(waiterCalls.status, "RESOLVED"),
          ),
        );

      if (parsed.data.closeSession) {
        await closeTableSessionInTx(tx, {
          sessionId: existing.tableSessionId,
          restaurantId,
          staffId: auth.session.staff.id,
          now,
        });
      }
    }

    return { payment: updatedPayment };
  });

  if ("error" in result) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }

  return NextResponse.json({ payment: result.payment });
}
