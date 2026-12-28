import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/db";
import { readJson } from "@/lib/read-json";
import { requireActiveRestaurantStaff } from "@/lib/staff-guard";
import {
  closeTableSessionInTx,
  lockTableSession,
  OpenBillError,
} from "@/lib/table-session";
import { closeSessionSchema } from "@/lib/validation";

const uuidSchema = z.string().uuid();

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

  // The reason is only there when part of the bill is not paid.
  const parsed = closeSessionSchema.safeParse(
    await readJson(request).catch(() => ({})),
  );
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid reason" }, { status: 400 });
  }

  const db = getDb();
  const restaurantId = auth.session.restaurant.id;

  const work = db.transaction(async (tx) => {
    const existing = await lockTableSession(tx, id, restaurantId);

    if (!existing) {
      return { error: "Table session not found", status: 404 as const };
    }
    if (existing.status === "CLOSED") {
      return { error: "Session is already closed", status: 409 as const };
    }

    const closedSession = await closeTableSessionInTx(tx, {
      sessionId: id,
      restaurantId,
      staffId: auth.session.staff.id,
      unpaidReason: parsed.data.unpaidReason,
    });

    return { session: closedSession };
  });
  const result = await work.catch((error: unknown) => {
    if (!(error instanceof OpenBillError)) throw error;
    return { error: error.message, status: 409 as const, ...error.amounts };
  });

  if ("error" in result) {
    const { status, ...body } = result;
    return NextResponse.json(body, { status });
  }

  return NextResponse.json({ session: result.session });
}
