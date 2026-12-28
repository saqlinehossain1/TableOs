import { and, desc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import {
  restaurants,
  restaurantTables,
  type SubscriptionPayment,
  subscriptionPayments,
} from "@/db/schema";
import type { DbTransaction } from "./table-session";

/**
 * How many tables the plan allows. Holds the restaurant until the transaction
 * ends, so tables added at the same moment are counted one after another.
 */
export async function lockTableLimit(tx: DbTransaction, restaurantId: string) {
  const [{ maxTables }] = await tx
    .select({ maxTables: restaurants.maxTables })
    .from(restaurants)
    .where(eq(restaurants.id, restaurantId))
    .for("no key update");
  return maxTables;
}

/** A plan payment as the pages show it. */
export type PlanPaymentItem = {
  id: string;
  plan: SubscriptionPayment["plan"];
  amount: number;
  method: string;
  trxId: string;
  senderPhone: string;
  status: string;
  paidUntil: string | null;
  createdAt: string;
};

export const toPlanPayment = (row: SubscriptionPayment): PlanPaymentItem => ({
  id: row.id,
  plan: row.plan,
  amount: Number(row.amount),
  method: row.method,
  trxId: row.trxId,
  senderPhone: row.senderPhone,
  status: row.status,
  paidUntil: row.paidUntil?.toISOString() ?? null,
  createdAt: row.createdAt.toISOString(),
});

/** The plan, the tables in use and the payments, newest first. */
export async function getPlanPaymentInfo(restaurantId: string) {
  const db = getDb();
  const [[restaurant], tableCount, payments] = await Promise.all([
    db
      .select({ plan: restaurants.subscriptionPlan })
      .from(restaurants)
      .where(eq(restaurants.id, restaurantId)),
    db.$count(
      restaurantTables,
      and(
        eq(restaurantTables.restaurantId, restaurantId),
        eq(restaurantTables.isActive, true),
      ),
    ),
    db
      .select()
      .from(subscriptionPayments)
      .where(eq(subscriptionPayments.restaurantId, restaurantId))
      .orderBy(desc(subscriptionPayments.createdAt))
      .limit(24),
  ]);
  return {
    plan: restaurant.plan,
    tableCount,
    payments: payments.map(toPlanPayment),
  };
}
