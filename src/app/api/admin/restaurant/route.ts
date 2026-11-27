import { and, eq, ne } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { restaurants } from "@/db/schema";
import { getVerifiedSession } from "@/lib/auth";
import { decryptText, encryptText } from "@/lib/crypto";
import { updateRestaurantProfileSchema } from "@/lib/validation";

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
  const [restaurant] = await db
    .select({
      id: restaurants.id,
      name: restaurants.name,
      slug: restaurants.slug,
      phone: restaurants.phone,
      address: restaurants.address,
      accentColor: restaurants.accentColor,
      logoUrl: restaurants.logoUrl,
      wifiSsid: restaurants.wifiSsid,
      wifiPasswordEnc: restaurants.wifiPasswordEnc,
      googleReviewUrl: restaurants.googleReviewUrl,
      vatPercent: restaurants.vatPercent,
      subscriptionPlan: restaurants.subscriptionPlan,
      subscriptionStatus: restaurants.subscriptionStatus,
      maxTables: restaurants.maxTables,
    })
    .from(restaurants)
    .where(eq(restaurants.id, auth.session.restaurant.id))
    .limit(1);

  if (!restaurant) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const { wifiPasswordEnc, ...rest } = restaurant;
  return NextResponse.json({
    restaurant: {
      ...rest,
      wifiPassword: wifiPasswordEnc ? decryptText(wifiPasswordEnc) : null,
    },
  });
}

export async function PATCH(request: Request) {
  const auth = requireActiveAdminSession(await getVerifiedSession());
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const parsed = updateRestaurantProfileSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid input" },
      { status: 400 },
    );
  }

  const data = parsed.data;
  const db = getDb();

  if (data.slug !== undefined) {
    const [existingSlug] = await db
      .select({ id: restaurants.id })
      .from(restaurants)
      .where(
        and(
          eq(restaurants.slug, data.slug),
          ne(restaurants.id, auth.session.restaurant.id),
        ),
      )
      .limit(1);

    if (existingSlug) {
      return NextResponse.json(
        { error: "This restaurant code is already in use. Pick another." },
        { status: 409 },
      );
    }
  }

  const [updated] = await db
    .update(restaurants)
    .set({
      ...(data.name !== undefined ? { name: data.name } : {}),
      ...(data.slug !== undefined ? { slug: data.slug } : {}),
      ...(data.phone !== undefined ? { phone: data.phone } : {}),
      ...(data.address !== undefined ? { address: data.address } : {}),
      ...(data.accentColor !== undefined
        ? { accentColor: data.accentColor }
        : {}),
      ...(data.logoUrl !== undefined ? { logoUrl: data.logoUrl || null } : {}),
      ...(data.wifiSsid !== undefined ? { wifiSsid: data.wifiSsid } : {}),
      ...(data.wifiPassword !== undefined
        ? {
            wifiPasswordEnc: data.wifiPassword
              ? encryptText(data.wifiPassword)
              : null,
          }
        : {}),
      ...(data.googleReviewUrl !== undefined
        ? { googleReviewUrl: data.googleReviewUrl || null }
        : {}),
      ...(data.vatPercent !== undefined
        ? { vatPercent: data.vatPercent.toFixed(2) }
        : {}),
      updatedAt: new Date(),
    })
    .where(eq(restaurants.id, auth.session.restaurant.id))
    .returning({
      id: restaurants.id,
      name: restaurants.name,
      slug: restaurants.slug,
      phone: restaurants.phone,
      address: restaurants.address,
      accentColor: restaurants.accentColor,
      logoUrl: restaurants.logoUrl,
      wifiSsid: restaurants.wifiSsid,
      wifiPasswordEnc: restaurants.wifiPasswordEnc,
      googleReviewUrl: restaurants.googleReviewUrl,
      vatPercent: restaurants.vatPercent,
      subscriptionPlan: restaurants.subscriptionPlan,
      subscriptionStatus: restaurants.subscriptionStatus,
      maxTables: restaurants.maxTables,
    });

  const { wifiPasswordEnc, ...rest } = updated;
  return NextResponse.json({
    restaurant: {
      ...rest,
      wifiPassword: wifiPasswordEnc ? decryptText(wifiPasswordEnc) : null,
    },
  });
}
