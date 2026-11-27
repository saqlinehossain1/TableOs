import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { accounts, restaurants, staffMembers } from "@/db/schema";
import { hashSecret, setSessionCookie } from "@/lib/auth";
import { checkRateLimit } from "@/lib/rate-limit";
import { getClientIp } from "@/lib/utils";
import { registerRestaurantSchema } from "@/lib/validation";

export async function POST(request: Request) {
  const ip = getClientIp(request.headers);
  const rate = checkRateLimit(`register:${ip}`, 10, 15 * 60 * 1000);
  if (!rate.allowed) {
    return NextResponse.json(
      {
        error: `Too many signup attempts. Try again in ${rate.retryAfterSeconds}s.`,
      },
      { status: 429 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const parsed = registerRestaurantSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: parsed.error.issues[0]?.message || "Invalid input",
        issues: parsed.error.flatten().fieldErrors,
      },
      { status: 400 },
    );
  }

  const data = parsed.data;
  const db = getDb();

  const [existingAccount] = await db
    .select({ id: accounts.id })
    .from(accounts)
    .where(eq(accounts.email, data.email))
    .limit(1);

  if (existingAccount) {
    return NextResponse.json(
      { error: "An account with this email already exists." },
      { status: 409 },
    );
  }

  const [existingRestaurant] = await db
    .select({ id: restaurants.id })
    .from(restaurants)
    .where(eq(restaurants.slug, data.slug))
    .limit(1);

  if (existingRestaurant) {
    return NextResponse.json(
      { error: "This restaurant URL code is already taken. Please choose another." },
      { status: 409 },
    );
  }

  const passwordHash = await hashSecret(data.password);

  const created = await db.transaction(async (tx) => {
    const [account] = await tx
      .insert(accounts)
      .values({
        email: data.email,
        passwordHash,
        fullName: data.ownerName,
        globalRole: "USER",
        isActive: true,
      })
      .returning({
        id: accounts.id,
        fullName: accounts.fullName,
      });

    const [restaurant] = await tx
      .insert(restaurants)
      .values({
        name: data.restaurantName,
        slug: data.slug,
        phone: data.phone,
        address: data.address,
        ownerAccountId: account.id,
        subscriptionPlan: "TRIAL",
        subscriptionStatus: "PENDING_APPROVAL",
        maxTables: 10,
      })
      .returning({
        id: restaurants.id,
        slug: restaurants.slug,
      });

    const [staff] = await tx
      .insert(staffMembers)
      .values({
        restaurantId: restaurant.id,
        accountId: account.id,
        name: data.ownerName,
        role: "OWNER",
        isActive: true,
      })
      .returning({ id: staffMembers.id });

    return { account, restaurant, staff };
  });

  await setSessionCookie({
    sessionType: "ACCOUNT",
    accountId: created.account.id,
    staffId: created.staff.id,
    restaurantId: created.restaurant.id,
    globalRole: "USER",
    restaurantRole: "OWNER",
    name: created.account.fullName,
  });

  return NextResponse.json(
    {
      ok: true,
      redirectTo: "/pending-approval",
      restaurantSlug: created.restaurant.slug,
    },
    { status: 201 },
  );
}
