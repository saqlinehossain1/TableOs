import { and, eq, isNotNull, ne } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { staffMembers } from "@/db/schema";
import { getVerifiedSession, hashSecret, verifySecret } from "@/lib/auth";
import { decryptText, encryptText } from "@/lib/crypto";
import { mayManagePerson } from "@/lib/owner-only";
import { readJson } from "@/lib/read-json";
import { isUuid } from "@/lib/utils";
import { updateStaffSchema } from "@/lib/validation";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const session = await getVerifiedSession();
  if (
    !session ||
    session.kind !== "RESTAURANT_STAFF" ||
    (session.staff.role !== "OWNER" && session.staff.role !== "MANAGER") ||
    session.restaurant.subscriptionStatus !== "ACTIVE"
  ) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await context.params;
  if (!isUuid(id)) {
    return NextResponse.json({ error: "Staff member not found" }, { status: 404 });
  }

  let body: unknown;
  try {
    body = await readJson(request);
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const parsed = updateStaffSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid input" },
      { status: 400 },
    );
  }

  const db = getDb();
  const [target] = await db
    .select()
    .from(staffMembers)
    .where(
      and(
        eq(staffMembers.id, id),
        eq(staffMembers.restaurantId, session.restaurant.id),
      ),
    )
    .limit(1);

  if (!target) {
    return NextResponse.json({ error: "Staff member not found" }, { status: 404 });
  }

  if (!mayManagePerson(session.staff.role, target.role)) {
    return NextResponse.json(
      { error: "Only the owner can change this person." },
      { status: 403 },
    );
  }

  if (target.role === "OWNER" && parsed.data.isActive === false) {
    return NextResponse.json(
      { error: "Cannot deactivate the restaurant owner." },
      { status: 400 },
    );
  }

  let nextPinHash: string | undefined;
  let nextPinEncrypted: string | undefined;
  if (parsed.data.pin) {
    const otherPins = await db
      .select({ id: staffMembers.id, pinHash: staffMembers.pinHash })
      .from(staffMembers)
      .where(
        and(
          eq(staffMembers.restaurantId, session.restaurant.id),
          ne(staffMembers.id, id),
          isNotNull(staffMembers.pinHash),
        ),
      );

    for (const member of otherPins) {
      if (member.pinHash && (await verifySecret(parsed.data.pin, member.pinHash))) {
        return NextResponse.json(
          { error: "This 4-digit PIN is already used by another staff member." },
          { status: 409 },
        );
      }
    }
    nextPinHash = await hashSecret(parsed.data.pin);
    nextPinEncrypted = encryptText(parsed.data.pin);
  }

  const [updated] = await db
    .update(staffMembers)
    .set({
      ...(parsed.data.isActive !== undefined
        ? { isActive: parsed.data.isActive }
        : {}),
      ...(nextPinHash ? { pinHash: nextPinHash, pinEncrypted: nextPinEncrypted } : {}),
    })
    .where(
      and(
        eq(staffMembers.id, id),
        eq(staffMembers.restaurantId, session.restaurant.id),
      ),
    )
    .returning({
      id: staffMembers.id,
      name: staffMembers.name,
      role: staffMembers.role,
      isActive: staffMembers.isActive,
      pinHash: staffMembers.pinHash,
      pinEncrypted: staffMembers.pinEncrypted,
      createdAt: staffMembers.createdAt,
    });

  return NextResponse.json({
    staff: {
      id: updated.id,
      name: updated.name,
      role: updated.role,
      isActive: updated.isActive,
      hasPin: Boolean(updated.pinHash),
      pin: updated.pinEncrypted ? decryptText(updated.pinEncrypted) : null,
      createdAt: updated.createdAt,
    },
  });
}
