/** Kept apart from guest-experience.ts, which pulls server encryption into the browser. */
function roundMoney(value: number): number {
  return Math.round(value * 100) / 100;
}

export function splitAmountEqually(
  totalAmount: number,
  peopleCount: number,
): number[] {
  const safePeople = Math.max(1, Math.min(20, Math.floor(peopleCount)));
  const safeTotal = Math.max(0, roundMoney(totalAmount));
  const baseShare = Math.floor((safeTotal / safePeople) * 100) / 100;
  const shares = Array.from({ length: safePeople }, () => baseShare);
  const distributed = roundMoney(baseShare * safePeople);
  const remainder = roundMoney(safeTotal - distributed);
  if (remainder > 0 && shares.length > 0) {
    shares[0] = roundMoney(shares[0] + remainder);
  }
  return shares;
}
