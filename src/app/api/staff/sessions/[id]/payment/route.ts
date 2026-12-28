import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/db";
import { payments } from "@/db/schema";
import { readJson } from "@/lib/read-json";
import { requireActiveRestaurantStaff } from "@/lib/staff-guard";
import {
  lockTableSession,
  readSessionBill,
  resolveBillCalls,
} from "@/lib/table-session";
import { takePaymentSchema } from "@/lib/validation";

const uuidSchema = z.string().uuid();

/**
 * Records money a guest gave the waiter without using the phone. The amount is
 * what is left on the bill, so nobody types a number here.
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

    // Money a guest already asked to pay is confirmed on that request instead.
    const { availableToRequest } = await readSessionBill(tx, id);
    if (availableToRequest <= 0) {
      return { error: "Nothing is left to pay", status: 409 as const };
    }

    const now = new Date();
    const [payment] = await tx
      .insert(payments)
      .values({
        restaurantId,
        tableId: session.tableId,
        tableSessionId: id,
        method: parsed.data.method,
        status: "PAID",
        amount: availableToRequest.toFixed(2),
        confirmedByStaffId: staffId,
        paidAt: now,
      })
      .returning();
    await resolveBillCalls(tx, { sessionId: id, staffId, now });
    return { payment };
  });

  if ("error" in result) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }
  return NextResponse.json({ payment: result.payment }, { status: 201 });
}
