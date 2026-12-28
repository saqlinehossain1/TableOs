import { and, eq, ne } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/db";
import {
  orders,
  restaurants,
  restaurantTables,
  reviews,
  tableSessions,
} from "@/db/schema";
import { effectiveStatus } from "@/lib/plans";
import { checkRateLimit } from "@/lib/rate-limit";
import { readJson } from "@/lib/read-json";
import { getClientIp } from "@/lib/utils";
import { guestReviewSchema } from "@/lib/validation";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await readJson(request);
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const parsed = guestReviewSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid review payload" },
      { status: 400 },
    );
  }

  const data = parsed.data;
  const db = getDb();

  const [restaurant] = await db
    .select()
    .from(restaurants)
    .where(eq(restaurants.slug, data.slug))
    .limit(1);

  if (!restaurant || effectiveStatus(restaurant) !== "ACTIVE") {
    return NextResponse.json({ error: "Restaurant unavailable" }, { status: 403 });
  }

  const [table] = await db
    .select()
    .from(restaurantTables)
    .where(
      and(
        eq(restaurantTables.restaurantId, restaurant.id),
        eq(restaurantTables.qrToken, data.qrToken),
      ),
    )
    .limit(1);

  if (!table) {
    return NextResponse.json({ error: "Invalid table QR" }, { status: 404 });
  }

  // Guests can submit feedback both during active dining and right after session close.
  const [session] = await db
    .select()
    .from(tableSessions)
    .where(
      and(
        eq(tableSessions.sessionToken, data.sessionToken),
        eq(tableSessions.tableId, table.id),
        eq(tableSessions.restaurantId, restaurant.id),
      ),
    )
    .limit(1);

  if (!session) {
    return NextResponse.json({ error: "Table session not found" }, { status: 404 });
  }

  // Dependency gate: a dining review can only be submitted after placing an order.
  const [placedOrder] = await db
    .select({ id: orders.id })
    .from(orders)
    .where(
      and(
        eq(orders.tableSessionId, session.id),
        eq(orders.restaurantId, restaurant.id),
        ne(orders.status, "CANCELLED"),
      ),
    )
    .limit(1);

  if (!placedOrder) {
    return NextResponse.json(
      { error: "Place at least one order before submitting a review." },
      { status: 400 },
    );
  }

  const ip = getClientIp(request.headers);
  const rate = checkRateLimit(
    `guest-review:${session.id}:${ip}`,
    3,
    10 * 60 * 1000,
  );
  if (!rate.allowed) {
    return NextResponse.json(
      { error: `Too many requests. Please wait ${rate.retryAfterSeconds}s.` },
      { status: 429 },
    );
  }

  const [existing] = await db
    .select({ id: reviews.id })
    .from(reviews)
    .where(eq(reviews.tableSessionId, session.id))
    .limit(1);

  if (existing) {
    return NextResponse.json(
      { error: "Feedback has already been submitted for this dining session." },
      { status: 409 },
    );
  }

  await db.insert(reviews).values({
    restaurantId: restaurant.id,
    tableId: table.id,
    tableSessionId: session.id,
    rating: data.rating,
    comment: data.comment.trim(),
    customerName: data.customerName.trim() || null,
    customerPhone: data.customerPhone.trim() || null,
  });

  // Write-only privacy: never return customerName / customerPhone in API response.
  return NextResponse.json(
    {
      reviewSubmitted: true,
      rating: data.rating,
      googleReviewUrl: restaurant.googleReviewUrl || null,
    },
    { status: 201 },
  );
}
