import { describe, expect, it } from "vitest";
import { calculateOrderTotals } from "../order-pricing";
import { generateSessionToken } from "../tokens";
import { guestWaiterCallSchema, placeGuestOrderSchema } from "../validation";

describe("Step 3 guest pricing and session tokens", () => {
  it("generates unique session tokens prefixed with ses_", () => {
    const s1 = generateSessionToken();
    const s2 = generateSessionToken();
    expect(s1).toMatch(/^ses_[A-Za-z0-9_-]{18,}$/);
    expect(s1).not.toBe(s2);
  });

  it("calculates subtotal, VAT, and total accurately", () => {
    const result = calculateOrderTotals(
      [
        { unitPrice: 420, quantity: 2 },
        { unitPrice: 110, quantity: 1 },
      ],
      5,
    );
    expect(result.subtotal).toBe(950);
    expect(result.taxAmount).toBe(47.5);
    expect(result.totalAmount).toBe(997.5);
  });

  it("validates waiter call and guest order schemas", () => {
    expect(
      guestWaiterCallSchema.safeParse({
        slug: "spice-garden",
        qrToken: "tb_1234567890",
        sessionToken: "ses_1234567890",
        callType: "WATER",
      }).success,
    ).toBe(true);

    expect(
      placeGuestOrderSchema.safeParse({
        slug: "spice-garden",
        qrToken: "tb_1234567890",
        sessionToken: "ses_1234567890",
        items: [],
      }).success,
    ).toBe(false);

    expect(
      placeGuestOrderSchema.safeParse({
        slug: "spice-garden",
        qrToken: "tb_1234567890",
        sessionToken: "ses_1234567890",
        items: [
          {
            menuItemId: "11111111-1111-4111-8111-111111111111",
            quantity: 2,
          },
        ],
      }).success,
    ).toBe(true);
  });
});
