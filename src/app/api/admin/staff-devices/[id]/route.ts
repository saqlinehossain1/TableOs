import { and, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/db";
import { staffDevices } from "@/db/schema";
import { requireActiveRestaurantAdmin } from "@/lib/admin-guard";

/** Removing a phone also ends the session that is open on it. */
export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireActiveRestaurantAdmin();
  if ("errorResponse" in auth) return auth.errorResponse;

  const id = z.string().uuid().safeParse((await context.params).id);
  if (!id.success) {
    return NextResponse.json({ error: "Device not found" }, { status: 404 });
  }

  // A phone that is already gone is what the owner wanted, so that is fine too.
  await getDb()
    .delete(staffDevices)
    .where(
      and(
        eq(staffDevices.id, id.data),
        eq(staffDevices.restaurantId, auth.session.restaurant.id),
      ),
    );
  return NextResponse.json({ ok: true });
}
