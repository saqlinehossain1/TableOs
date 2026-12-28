import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { accounts, restaurants, staffMembers } from "@/db/schema";
import { hashSecret, setSessionCookie } from "@/lib/auth";
import { PLANS } from "@/lib/plans";
import { checkSharedLimit } from "@/lib/shared-limit";
import { readJson } from "@/lib/read-json";
import { getClientIp, isDuplicate } from "@/lib/utils";
import { registerRestaurantSchema } from "@/lib/validation";

/** Why this email or restaurant code cannot be used, or null when it can. */
async function findTaken(email: string, slug: string) {
  const db = getDb();
  const [[account], [restaurant]] = await Promise.all([
    db.select({ id: accounts.id }).from(accounts).where(eq(accounts.email, email)).limit(1),
    db
      .select({ id: restaurants.id })
      .from(restaurants)
      .where(eq(restaurants.slug, slug))
      .limit(1),
  ]);
  if (account) return "An account with this email already exists.";
  if (restaurant) {
    return "This restaurant URL code is already taken. Please choose another.";
  }
  return null;
}

export async function POST(request: Request) {
  const ip = getClientIp(request.headers);
  const rate = await checkSharedLimit(`register:${ip}`, 10, 15 * 60 * 1000);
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
    body = await readJson(request);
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

  const refusal = async () => {
    const taken = await findTaken(data.email, data.slug);
    return taken && NextResponse.json({ error: taken }, { status: 409 });
  };
  const refused = await refusal();
  if (refused) return refused;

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
        subscriptionPlan: data.plan,
        subscriptionStatus: "PENDING_APPROVAL",
        maxTables: PLANS[data.plan].maxTables,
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
  }).catch((error) => {
    if (isDuplicate(error)) return null;
    throw error;
  });

  if (!created) {
    return (
      (await refusal()) ??
      NextResponse.json({ error: "Please try again." }, { status: 409 })
    );
  }

  await setSessionCookie({
    sessionType: "ACCOUNT",
    accountId: created.account.id,
    staffId: created.staff.id,
    restaurantId: created.restaurant.id,
    globalRole: "USER",
    restaurantRole: "OWNER",
    name: created.account.fullName,
  }, passwordHash);

  return NextResponse.json(
    {
      ok: true,
      redirectTo: "/pending-approval",
      restaurantSlug: created.restaurant.slug,
    },
    { status: 201 },
  );
}
