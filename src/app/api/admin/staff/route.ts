import { and, desc, eq, isNotNull } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { staffMembers } from "@/db/schema";
import { getVerifiedSession, hashSecret, verifySecret } from "@/lib/auth";
import { decryptText, encryptText } from "@/lib/crypto";
import { mayManagePerson } from "@/lib/owner-only";
import { readJson } from "@/lib/read-json";
import { createStaffSchema } from "@/lib/validation";

function requireActiveAdminSession(
  session: Awaited<ReturnType<typeof getVerifiedSession>>,
) {
  if (!session || session.kind !== "RESTAURANT_STAFF") {
    return { error: "Unauthorized", status: 401 as const };
  }
  if (session.staff.role !== "OWNER" && session.staff.role !== "MANAGER") {
    return { error: "Forbidden", status: 403 as const };
  }
  if (session.restaurant.subscriptionStatus !== "ACTIVE") {
    return { error: "Restaurant is not active", status: 403 as const };
  }
  return { session };
}

export async function GET() {
  const auth = requireActiveAdminSession(await getVerifiedSession());
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const db = getDb();
  const rows = await db
    .select({
      id: staffMembers.id,
      name: staffMembers.name,
      role: staffMembers.role,
      isActive: staffMembers.isActive,
      createdAt: staffMembers.createdAt,
      pinHash: staffMembers.pinHash,
      pinEncrypted: staffMembers.pinEncrypted,
    })
    .from(staffMembers)
    .where(eq(staffMembers.restaurantId, auth.session.restaurant.id))
    .orderBy(desc(staffMembers.createdAt));

  return NextResponse.json({
    staff: rows.map((row) => ({
      id: row.id,
      name: row.name,
      role: row.role,
      isActive: row.isActive,
      hasPin: Boolean(row.pinHash),
      pin:
        row.pinEncrypted && mayManagePerson(auth.session.staff.role, row.role)
          ? decryptText(row.pinEncrypted)
          : null,
      createdAt: row.createdAt,
    })),
  });
}

export async function POST(request: Request) {
  const auth = requireActiveAdminSession(await getVerifiedSession());
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  let body: unknown;
  try {
    body = await readJson(request);
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const parsed = createStaffSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid input" },
      { status: 400 },
    );
  }

  const { name, role, pin } = parsed.data;
  if (!mayManagePerson(auth.session.staff.role, role)) {
    return NextResponse.json(
      { error: "Only the owner can add a manager." },
      { status: 403 },
    );
  }
  const db = getDb();

  // Ensure 4-digit PIN is unique within this restaurant so PIN login maps unambiguously.
  const existingPins = await db
    .select({ id: staffMembers.id, pinHash: staffMembers.pinHash })
    .from(staffMembers)
    .where(
      and(
        eq(staffMembers.restaurantId, auth.session.restaurant.id),
        isNotNull(staffMembers.pinHash),
      ),
    );

  for (const member of existingPins) {
    if (member.pinHash && (await verifySecret(pin, member.pinHash))) {
      return NextResponse.json(
        { error: "This 4-digit PIN is already assigned to another staff member." },
        { status: 409 },
      );
    }
  }

  const pinHash = await hashSecret(pin);
  const pinEncrypted = encryptText(pin);
  const [created] = await db
    .insert(staffMembers)
    .values({
      restaurantId: auth.session.restaurant.id,
      name,
      role,
      pinHash,
      pinEncrypted,
      isActive: true,
    })
    .returning({
      id: staffMembers.id,
      name: staffMembers.name,
      role: staffMembers.role,
      isActive: staffMembers.isActive,
      createdAt: staffMembers.createdAt,
    });

  return NextResponse.json(
    { staff: { ...created, hasPin: true, pin } },
    { status: 201 },
  );
}
