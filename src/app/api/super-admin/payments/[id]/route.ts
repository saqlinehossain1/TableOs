import { and, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/db";
import { auditLogs, restaurants, subscriptionPayments } from "@/db/schema";
import { getVerifiedSession } from "@/lib/auth";
import { endAfterPayment, PLANS, type PaidPlanId } from "@/lib/plans";
import { readJson } from "@/lib/read-json";
import { reviewPaymentSchema } from "@/lib/validation";

/** TableOS found the money, or did not. Finding it opens the plan for a month. */
export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const session = await getVerifiedSession();
  if (!session || session.kind !== "SUPER_ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const id = z.string().uuid().safeParse((await context.params).id);
  const parsed = reviewPaymentSchema.safeParse(await readJson(request).catch(() => null));
  if (!id.success || !parsed.success) {
    return NextResponse.json({ error: "Invalid input" }, { status: 400 });
  }

  const found = parsed.data.found;
  const now = new Date();

  const done = await getDb().transaction(async (tx) => {
    // Only a waiting payment changes, so a double click cannot add two months.
    const [payment] = await tx
      .update(subscriptionPayments)
      .set({
        status: found ? "CONFIRMED" : "REJECTED",
        reviewedAt: now,
        reviewedByAccountId: session.account.id,
      })
      .where(
        and(
          eq(subscriptionPayments.id, id.data),
          eq(subscriptionPayments.status, "PENDING"),
        ),
      )
      .returning();
    if (!payment) return false;

    let paidUntil: Date | null = null;
    if (found) {
      const plan = payment.plan as PaidPlanId;
      const [restaurant] = await tx
        .select()
        .from(restaurants)
        .where(eq(restaurants.id, payment.restaurantId))
        .for("update");
      paidUntil = endAfterPayment(
        { plan: restaurant.subscriptionPlan, endsAt: restaurant.planEndsAt },
        plan,
        now,
      );
      await tx
        .update(restaurants)
        .set({
          // Someone TableOS suspended or declined stays so until it is turned on by hand.
          ...(restaurant.subscriptionStatus === "PENDING_APPROVAL" && {
            subscriptionStatus: "ACTIVE" as const,
          }),
          subscriptionPlan: plan,
          // A higher limit that TableOS agreed on earlier stays with the plan.
          maxTables:
            restaurant.subscriptionPlan === plan
              ? Math.max(restaurant.maxTables, PLANS[plan].maxTables)
              : PLANS[plan].maxTables,
          planEndsAt: paidUntil,
          updatedAt: now,
        })
        .where(eq(restaurants.id, restaurant.id));
      await tx
        .update(subscriptionPayments)
        .set({ paidUntil })
        .where(eq(subscriptionPayments.id, payment.id));
    }

    await tx.insert(auditLogs).values({
      actorAccountId: session.account.id,
      targetRestaurantId: payment.restaurantId,
      action: found ? "PAYMENT_CONFIRMED" : "PAYMENT_REJECTED",
      metadata: JSON.stringify({
        plan: payment.plan,
        amount: Number(payment.amount),
        method: payment.method,
        trxId: payment.trxId,
        paidUntil: paidUntil?.toISOString() ?? null,
      }),
    });
    return true;
  });

  if (!done) {
    return NextResponse.json(
      { error: "This payment was changed or already checked." },
      { status: 409 },
    );
  }
  return NextResponse.json({ ok: true });
}
