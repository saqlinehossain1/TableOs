import { and, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/db";
import { tableSessions } from "@/db/schema";
import { requireActiveRestaurantStaff } from "@/lib/staff-guard";
import { closeTableSessionInTx } from "@/lib/table-session";

const uuidSchema = z.string().uuid();

export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireActiveRestaurantStaff(["OWNER", "MANAGER", "WAITER"]);
  if ("errorResponse" in auth) return auth.errorResponse;

  const { id } = await context.params;
  if (!uuidSchema.safeParse(id).success) {
    return NextResponse.json({ error: "Invalid session id" }, { status: 400 });
  }

  const db = getDb();
  const restaurantId = auth.session.restaurant.id;

  const result = await db.transaction(async (tx) => {
    const [existing] = await tx
      .select()
      .from(tableSessions)
      .where(
        and(
          eq(tableSessions.id, id),
          eq(tableSessions.restaurantId, restaurantId),
        ),
      )
      .limit(1);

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
    });

    return { session: closedSession };
  });

  if ("error" in result) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }

  return NextResponse.json({ session: result.session });
}
