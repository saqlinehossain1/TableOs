/** Prices, limits and dates of the plans. Every page reads them from here. */
export type PlanId = "TRIAL" | "BASIC" | "PRO";
export type PaidPlanId = Exclude<PlanId, "TRIAL">;

export const PLAN_IDS: PlanId[] = ["TRIAL", "BASIC", "PRO"];
export const PAID_PLAN_IDS: PaidPlanId[] = ["BASIC", "PRO"];

export const PLANS: Record<PlanId, { price: number; maxTables: number }> = {
  TRIAL: { price: 0, maxTables: 10 },
  BASIC: { price: 1500, maxTables: 25 },
  PRO: { price: 3500, maxTables: 100 },
};

export const TRIAL_DAYS = 14;
/** Days that everything keeps working after the end date. */
export const GRACE_DAYS = 3;
/** Days before the end date that the owner starts to see a reminder. */
export const REMIND_DAYS = 7;

const DAY = 24 * 60 * 60 * 1000;

export const planForTables = (tables: number): PaidPlanId =>
  tables <= PLANS.BASIC.maxTables ? "BASIC" : "PRO";

/** The same day next month, or its last day when that month is shorter. */
export function addMonth(from: Date): Date {
  const next = new Date(from);
  next.setUTCMonth(next.getUTCMonth() + 1);
  if (next.getUTCDate() !== from.getUTCDate()) next.setUTCDate(0);
  return next;
}

export const serviceStopsAt = (endsAt: Date) =>
  new Date(endsAt.getTime() + GRACE_DAYS * DAY);

export const isPlanOver = (endsAt: Date | null, now = new Date()) =>
  endsAt !== null && now > serviceStopsAt(endsAt);

/** Days until the end date, counting a part of a day as one. Zero or less: it is over. */
export const daysLeft = (endsAt: Date, now = new Date()) =>
  Math.ceil((endsAt.getTime() - now.getTime()) / DAY);

/**
 * An active restaurant whose plan ran out counts as suspended. It is worked out
 * on every read, so nothing has to run at midnight and a payment opens it at once.
 */
export function effectiveStatus<Status extends string>(
  restaurant: { subscriptionStatus: Status; planEndsAt: Date | null },
  now = new Date(),
): Status | "SUSPENDED" {
  return restaurant.subscriptionStatus === "ACTIVE" &&
    isPlanOver(restaurant.planEndsAt, now)
    ? "SUSPENDED"
    : restaurant.subscriptionStatus;
}

/**
 * The end date after paying for one month of `next`. Days that are left are not
 * lost: trial days are kept, and paid days are carried over at their value, so
 * ten Basic days become a little over four Pro days.
 */
export function endAfterPayment(
  current: { plan: PlanId; endsAt: Date | null },
  next: PaidPlanId,
  now = new Date(),
): Date {
  const { plan, endsAt } = current;
  if (!endsAt || isPlanOver(endsAt, now)) return addMonth(now);
  // Paid during the extra days: the month counts from the old end date.
  if (endsAt <= now) return addMonth(endsAt);
  if (plan === next || plan === "TRIAL") return addMonth(endsAt);
  const left = endsAt.getTime() - now.getTime();
  const value = left * (PLANS[plan].price / PLANS[next].price);
  return new Date(addMonth(now).getTime() + value);
}

/** Approval without a payment always opens a trial, whichever plan was chosen. */
export const trialEnd = (now = new Date()) =>
  new Date(now.getTime() + TRIAL_DAYS * DAY);
