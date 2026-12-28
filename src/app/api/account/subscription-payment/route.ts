import { and, eq, ne } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { restaurantTables, subscriptionPayments } from "@/db/schema";
import { getVerifiedSession } from "@/lib/auth";
import { planForTables, PLANS } from "@/lib/plans";
import { checkRateLimit } from "@/lib/rate-limit";
import { readJson } from "@/lib/read-json";
import { toPlanPayment } from "@/lib/subscription";
import { isDuplicate } from "@/lib/utils";
import { planPaymentSchema } from "@/lib/validation";

/** The owner reports a payment. It changes nothing until TableOS confirms it. */
export async function POST(request: Request) {
  const session = await getVerifiedSession();
  if (!session || session.kind !== "RESTAURANT_STAFF") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { restaurant, staff } = session;
  // Someone who was declined or suspended by hand has to talk to TableOS first.
  const mayPay =
    restaurant.subscriptionStatus === "ACTIVE" ||
    restaurant.subscriptionStatus === "PENDING_APPROVAL" ||
    restaurant.planOver;
  if (staff.role !== "OWNER" || !mayPay) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const rate = checkRateLimit(`plan-payment:${restaurant.id}`, 10, 10 * 60 * 1000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: `Too many attempts. Try again in ${rate.retryAfterSeconds}s.` },
      { status: 429 },
    );
  }

  const parsed = planPaymentSchema.safeParse(await readJson(request).catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid input", issues: parsed.error.flatten().fieldErrors },
      { status: 400 },
    );
  }

  const { plan, method, trxId, senderPhone } = parsed.data;
  const db = getDb();
  const tableCount = await db.$count(
    restaurantTables,
    and(
      eq(restaurantTables.restaurantId, restaurant.id),
      eq(restaurantTables.isActive, true),
    ),
  );
  if (plan === "BASIC" && planForTables(tableCount) !== "BASIC") {
    return NextResponse.json(
      { error: "Basic does not cover this many tables." },
      { status: 422 },
    );
  }

  const isWaiting = and(
    eq(subscriptionPayments.restaurantId, restaurant.id),
    eq(subscriptionPayments.status, "PENDING"),
  );
  const saved = await db
    .transaction(async (tx) => {
      const sameTrx = await tx
        .select({
          restaurantId: subscriptionPayments.restaurantId,
          status: subscriptionPayments.status,
        })
        .from(subscriptionPayments)
        .where(
          and(
            eq(subscriptionPayments.trxId, trxId),
            ne(subscriptionPayments.status, "REJECTED"),
          ),
        );
      const isOwnWaiting = (row: (typeof sameTrx)[number]) =>
        row.restaurantId === restaurant.id && row.status === "PENDING";
      if (!sameTrx.every(isOwnWaiting)) return null;

      // Sending again corrects the one that is still waiting.
      await tx.delete(subscriptionPayments).where(isWaiting);
      const [row] = await tx
        .insert(subscriptionPayments)
        .values({
          restaurantId: restaurant.id,
          plan,
          amount: PLANS[plan].price.toFixed(2),
          method,
          trxId,
          senderPhone,
        })
        .returning();
      return row;
    })
    .catch((error) => {
      if (isDuplicate(error)) return null;
      throw error;
    });

  if (!saved) {
    return NextResponse.json(
      { error: "This transaction ID was already used." },
      { status: 409 },
    );
  }
  return NextResponse.json({ payment: toPlanPayment(saved) }, { status: 201 });
}
