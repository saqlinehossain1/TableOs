import { and, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/db";
import { payments } from "@/db/schema";
import { readJson } from "@/lib/read-json";
import { requireActiveRestaurantStaff } from "@/lib/staff-guard";
import {
  closeTableSessionInTx,
  lockTableSession,
  OpenBillError,
  resolveBillCalls,
} from "@/lib/table-session";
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
    body = await readJson(request);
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

  const work = db.transaction(async (tx) => {
    const thisPayment = and(
      eq(payments.id, id),
      eq(payments.restaurantId, restaurantId),
    );
    const [found] = await tx
      .select({ sessionId: payments.tableSessionId })
      .from(payments)
      .where(thisPayment);
    if (!found) {
      return { error: "Payment record not found", status: 404 as const };
    }

    // Read again under the lock: someone may have just handled this payment.
    await lockTableSession(tx, found.sessionId, restaurantId);
    const [existing] = await tx.select().from(payments).where(thisPayment);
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
      .where(thisPayment)
      .returning();

    if (parsed.data.status === "PAID") {
      await resolveBillCalls(tx, {
        sessionId: existing.tableSessionId,
        staffId: auth.session.staff.id,
        now,
      });

      if (parsed.data.closeSession) {
        await closeTableSessionInTx(tx, {
          sessionId: existing.tableSessionId,
          restaurantId,
          staffId: auth.session.staff.id,
          unpaidReason: parsed.data.unpaidReason,
          now,
        });
      }
    }

    return { payment: updatedPayment };
  });
  const result = await work.catch((error: unknown) => {
    if (!(error instanceof OpenBillError)) throw error;
    return { error: error.message, status: 409 as const, ...error.amounts };
  });

  if ("error" in result) {
    const { status, ...body } = result;
    return NextResponse.json(body, { status });
  }

  return NextResponse.json({ payment: result.payment });
}
