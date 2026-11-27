import { and, eq, isNotNull } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { restaurants, staffMembers } from "@/db/schema";
import { setSessionCookie, verifySecret } from "@/lib/auth";
import { checkRateLimit } from "@/lib/rate-limit";
import { getClientIp } from "@/lib/utils";
import { staffPinLoginSchema } from "@/lib/validation";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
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

  const { restaurantSlug, pin } = parsed.data;
  const ip = getClientIp(request.headers);
  const rate = checkRateLimit(
    `staff-pin:${ip}:${restaurantSlug}`,
    5,
    10 * 60 * 1000,
  );
  if (!rate.allowed) {
    return NextResponse.json(
      {
        error: `Too many PIN attempts. Locked for ${rate.retryAfterSeconds}s.`,
      },
      { status: 429 },
    );
  }

  const db = getDb();
  const [restaurant] = await db
    .select({
      id: restaurants.id,
      slug: restaurants.slug,
      subscriptionStatus: restaurants.subscriptionStatus,
    })
    .from(restaurants)
    .where(eq(restaurants.slug, restaurantSlug))
    .limit(1);

  if (!restaurant) {
    return NextResponse.json(
      { error: "Invalid restaurant code or PIN." },
      { status: 401 },
    );
  }

  if (restaurant.subscriptionStatus !== "ACTIVE") {
    return NextResponse.json(
      {
        error:
          restaurant.subscriptionStatus === "SUSPENDED"
            ? "This restaurant account is currently suspended."
            : "This restaurant is awaiting Super Admin approval.",
      },
      { status: 403 },
    );
  }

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
        eq(staffMembers.restaurantId, restaurant.id),
        eq(staffMembers.isActive, true),
        isNotNull(staffMembers.pinHash),
      ),
    );

  let matchedMember: (typeof candidates)[number] | null = null;
  for (const candidate of candidates) {
    if (candidate.pinHash && (await verifySecret(pin, candidate.pinHash))) {
      matchedMember = candidate;
      break;
    }
  }

  if (!matchedMember) {
    return NextResponse.json(
      { error: "Invalid restaurant code or PIN." },
      { status: 401 },
    );
  }

  await setSessionCookie({
    sessionType: "STAFF_PIN",
    staffId: matchedMember.id,
    restaurantId: restaurant.id,
    restaurantRole: matchedMember.role,
    name: matchedMember.name,
  });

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
