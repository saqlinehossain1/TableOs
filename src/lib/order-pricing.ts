export type PricedLineInput = {
  unitPrice: number;
  quantity: number;
};

export function calculateOrderTotals(
  lines: PricedLineInput[],
  vatPercent: number,
): {
  subtotal: number;
  taxAmount: number;
  totalAmount: number;
} {
  const rawSubtotal = lines.reduce(
    (sum, line) => sum + line.unitPrice * line.quantity,
    0,
  );
  const subtotal = Math.round(rawSubtotal * 100) / 100;
  const safeVat = Math.max(0, Math.min(100, vatPercent));
  const taxAmount = Math.round(subtotal * (safeVat / 100) * 100) / 100;
  const totalAmount = Math.round((subtotal + taxAmount) * 100) / 100;

  return { subtotal, taxAmount, totalAmount };
}
