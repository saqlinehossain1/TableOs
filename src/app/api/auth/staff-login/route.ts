import { and, eq, inArray, isNotNull } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { staffDevices, staffMembers } from "@/db/schema";
import { setSessionCookie, verifySecret } from "@/lib/auth";
import { checkSharedLimit, refundSharedLimit } from "@/lib/shared-limit";
import { readJson } from "@/lib/read-json";
import { findDevice, readDeviceToken, setDeviceCookie } from "@/lib/staff-device";
import { staffPinLoginSchema } from "@/lib/validation";

/** A PIN only works on a phone or tablet that the owner has linked. */
export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await readJson(request);
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const parsed = staffPinLoginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid login details" },
      { status: 400 },
    );
  }

  const token = await readDeviceToken();
  const device = await findDevice(token);
  if (!token || !device) {
    return NextResponse.json(
      { error: "This phone is not linked to a restaurant." },
      { status: 409 },
    );
  }

  // Counted per phone, so one person's mistakes do not lock out the others.
  const limitKey = `staff-pin:${device.id}`;
  const rate = await checkSharedLimit(limitKey, 5, 10 * 60 * 1000);
  if (!rate.allowed) {
    return NextResponse.json(
      {
        error: `Too many PIN attempts. Locked for ${rate.retryAfterSeconds}s.`,
      },
      { status: 429 },
    );
  }

  if (device.subscriptionStatus !== "ACTIVE") {
    return NextResponse.json(
      { error: "This restaurant is not active." },
      { status: 403 },
    );
  }

  const db = getDb();
  const candidates = await db
    .select({
      id: staffMembers.id,
      name: staffMembers.name,
      role: staffMembers.role,
      pinHash: staffMembers.pinHash,
    })
    .from(staffMembers)
    .where(
      and(
        eq(staffMembers.restaurantId, device.restaurantId),
        eq(staffMembers.isActive, true),
        isNotNull(staffMembers.pinHash),
        // A shared tablet stands in the open, so it never opens the admin.
        device.staffId
          ? eq(staffMembers.id, device.staffId)
          : inArray(staffMembers.role, ["WAITER", "KITCHEN"]),
      ),
    );

  let matchedMember: (typeof candidates)[number] | null = null;
  for (const candidate of candidates) {
    if (
      candidate.pinHash &&
      (await verifySecret(parsed.data.pin, candidate.pinHash))
    ) {
      matchedMember = candidate;
      break;
    }
  }

  if (!matchedMember) {
    return NextResponse.json({ error: "Wrong PIN." }, { status: 401 });
  }
  await refundSharedLimit(limitKey);

  await db
    .update(staffDevices)
    .set({ lastUsedAt: new Date() })
    .where(eq(staffDevices.id, device.id));
  await setDeviceCookie(token);
  await setSessionCookie({
    sessionType: "STAFF_PIN",
    staffId: matchedMember.id,
    deviceId: device.id,
    restaurantId: device.restaurantId,
    restaurantRole: matchedMember.role,
    name: matchedMember.name,
  }, matchedMember.pinHash);

  const redirectTo =
    matchedMember.role === "KITCHEN"
      ? "/kitchen"
      : matchedMember.role === "WAITER"
        ? "/staff"
        : "/admin";

  return NextResponse.json({
    ok: true,
    redirectTo,
    staffName: matchedMember.name,
    role: matchedMember.role,
  });
}
