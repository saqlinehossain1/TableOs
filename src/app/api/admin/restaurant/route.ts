import { and, eq, ne } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { restaurants } from "@/db/schema";
import { getVerifiedSession } from "@/lib/auth";
import { decryptText, encryptText } from "@/lib/crypto";
import { readJson } from "@/lib/read-json";
import { isDuplicate } from "@/lib/utils";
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

const codeTaken = () =>
  NextResponse.json(
    { error: "This restaurant code is already in use. Pick another." },
    { status: 409 },
  );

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
    body = await readJson(request, 1_300_000);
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

  if (
    data.slug !== undefined &&
    data.slug !== auth.session.restaurant.slug &&
    auth.session.staff.role !== "OWNER"
  ) {
    return NextResponse.json(
      { error: "Only the owner can change the restaurant code." },
      { status: 403 },
    );
  }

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
      return codeTaken();
    }
  }

  const saved = await db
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
    })
    .catch((error) => {
      if (isDuplicate(error)) return null;
      throw error;
    });

  if (!saved) return codeTaken();
  const { wifiPasswordEnc, ...rest } = saved[0];
  return NextResponse.json({
    restaurant: {
      ...rest,
      wifiPassword: wifiPasswordEnc ? decryptText(wifiPasswordEnc) : null,
    },
  });
}
