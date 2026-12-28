import { and, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/db";
import { waiterCalls } from "@/db/schema";
import { readJson } from "@/lib/read-json";
import { requireActiveRestaurantStaff } from "@/lib/staff-guard";
import { resolveWaiterCallSchema } from "@/lib/validation";

const uuidSchema = z.string().uuid();

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireActiveRestaurantStaff(["OWNER", "MANAGER", "WAITER"]);
  if ("errorResponse" in auth) return auth.errorResponse;

  const { id } = await context.params;
  if (!uuidSchema.safeParse(id).success) {
    return NextResponse.json({ error: "Invalid waiter call id" }, { status: 400 });
  }

  let body: unknown;
  try {
    body = await readJson(request);
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const parsed = resolveWaiterCallSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid status" },
      { status: 400 },
    );
  }

  const db = getDb();
  const [updated] = await db
    .update(waiterCalls)
    .set({
      status: parsed.data.status,
      resolvedByStaffId: auth.session.staff.id,
      resolvedAt: parsed.data.status === "RESOLVED" ? new Date() : null,
    })
    .where(
      and(
        eq(waiterCalls.id, id),
        eq(waiterCalls.restaurantId, auth.session.restaurant.id),
      ),
    )
    .returning();

  if (!updated) {
    return NextResponse.json({ error: "Waiter call not found" }, { status: 404 });
  }

  return NextResponse.json({ call: updated });
}
