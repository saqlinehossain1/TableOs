import { and, eq, isNull, lt, or } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { staffDevices, staffMembers } from "@/db/schema";
import { requireActiveRestaurantAdmin } from "@/lib/admin-guard";
import { readJson } from "@/lib/read-json";
import {
  hashDeviceSecret,
  LINK_MINUTES,
  listDevices,
  newDeviceSecret,
} from "@/lib/staff-device";
import { createDeviceLinkSchema } from "@/lib/validation";

export async function GET() {
  const auth = await requireActiveRestaurantAdmin();
  if ("errorResponse" in auth) return auth.errorResponse;
  return NextResponse.json({
    devices: await listDevices(auth.session.restaurant.id),
  });
}

/** Makes a link code for one person, or for a shared tablet when staffId is null. */
export async function POST(request: Request) {
  const auth = await requireActiveRestaurantAdmin();
  if ("errorResponse" in auth) return auth.errorResponse;

  const parsed = createDeviceLinkSchema.safeParse(
    await readJson(request).catch(() => null),
  );
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid input" }, { status: 400 });
  }

  const { staffId } = parsed.data;
  const restaurantId = auth.session.restaurant.id;
  const db = getDb();

  if (staffId) {
    const [person] = await db
      .select({ role: staffMembers.role, isActive: staffMembers.isActive })
      .from(staffMembers)
      .where(
        and(
          eq(staffMembers.id, staffId),
          eq(staffMembers.restaurantId, restaurantId),
        ),
      )
      .limit(1);
    // The owner signs in with email and never needs a PIN phone.
    if (!person || !person.isActive || person.role === "OWNER") {
      return NextResponse.json({ error: "Staff member not found" }, { status: 404 });
    }
  }

  const now = new Date();
  const code = newDeviceSecret();
  const expiresAt = new Date(now.getTime() + LINK_MINUTES * 60 * 1000);

  await db.transaction(async (tx) => {
    // Only the newest code of a person works. Old unused ones go as well.
    await tx
      .delete(staffDevices)
      .where(
        and(
          eq(staffDevices.restaurantId, restaurantId),
          isNull(staffDevices.linkedAt),
          or(
            lt(staffDevices.linkExpiresAt, now),
            staffId
              ? eq(staffDevices.staffId, staffId)
              : isNull(staffDevices.staffId),
          ),
        ),
      );
    await tx.insert(staffDevices).values({
      restaurantId,
      staffId,
      linkCodeHash: hashDeviceSecret(code),
      linkExpiresAt: expiresAt,
    });
  });

  return NextResponse.json({ code }, { status: 201 });
}
