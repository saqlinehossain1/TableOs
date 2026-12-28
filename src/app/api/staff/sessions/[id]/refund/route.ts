import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/db";
import { payments } from "@/db/schema";
import { readJson } from "@/lib/read-json";
import { requireActiveRestaurantStaff } from "@/lib/staff-guard";
import {
  lockTableSession,
  readSessionBill,
} from "@/lib/table-session";
import { takePaymentSchema } from "@/lib/validation";

const uuidSchema = z.string().uuid();

/**
 * Records money the waiter gave back, because food was cancelled after the
 * guest had paid. It is stored as a payment below zero, so every total that
 * adds up payments is right on its own. Nobody types the amount here.
 */
export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireActiveRestaurantStaff(["OWNER", "MANAGER", "WAITER"]);
  if ("errorResponse" in auth) return auth.errorResponse;

  const { id } = await context.params;
  if (!uuidSchema.safeParse(id).success) {
    return NextResponse.json({ error: "Invalid session id" }, { status: 400 });
  }
  const parsed = takePaymentSchema.safeParse(
    await readJson(request).catch(() => null),
  );
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid payment method" }, { status: 400 });
  }

  const restaurantId = auth.session.restaurant.id;
  const staffId = auth.session.staff.id;

  const result = await getDb().transaction(async (tx) => {
    const session = await lockTableSession(tx, id, restaurantId);
    if (!session) {
      return { error: "Table session not found", status: 404 as const };
    }
    if (session.status === "CLOSED") {
      return { error: "Session is already closed", status: 409 as const };
    }

    const { refundDue } = await readSessionBill(tx, id);
    if (refundDue <= 0) {
      return { error: "There is nothing to give back", status: 409 as const };
    }

    const [payment] = await tx
      .insert(payments)
      .values({
        restaurantId,
        tableId: session.tableId,
        tableSessionId: id,
        method: parsed.data.method,
        status: "PAID",
        amount: (-refundDue).toFixed(2),
        confirmedByStaffId: staffId,
        paidAt: new Date(),
      })
      .returning();
    return { payment };
  });

  if ("error" in result) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }
  return NextResponse.json({ payment: result.payment }, { status: 201 });
}
