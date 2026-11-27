import { describe, expect, it } from "vitest";
import { encryptText } from "../crypto";
import {
  calculateSessionBill,
  isSessionWifiUnlocked,
  resolveGuestWifi,
} from "../guest-experience";
import {
  guestPaymentRequestSchema,
  guestReviewSchema,
  staffPaymentActionSchema,
} from "../validation";

describe("Step 5 guest billing, Wi-Fi unlock, and reviews", () => {
  it("calculates session bill ignoring cancelled orders and tracking paid amount", () => {
    const bill = calculateSessionBill(
      [
        { status: "SERVED", subtotal: "500.00", taxAmount: "25.00", totalAmount: "525.00" },
        { status: "CONFIRMED", subtotal: "200.00", taxAmount: "10.00", totalAmount: "210.00" },
        { status: "CANCELLED", subtotal: "999.00", taxAmount: "49.95", totalAmount: "1048.95" },
      ],
      [
        { status: "PAID", amount: "525.00" },
        { status: "REQUESTED", amount: "210.00" },
      ],
    );

    expect(bill.activeOrderCount).toBe(2);
    expect(bill.subtotal).toBe(700);
    expect(bill.taxAmount).toBe(35);
    expect(bill.totalAmount).toBe(735);
    expect(bill.paidAmount).toBe(525);
    expect(bill.remainingDue).toBe(210);
    expect(bill.isFullyPaid).toBe(false);

    const settled = calculateSessionBill(
      [{ status: "SERVED", subtotal: "500.00", taxAmount: "25.00", totalAmount: "525.00" }],
      [{ status: "PAID", amount: "525.00" }],
    );
    expect(settled.remainingDue).toBe(0);
    expect(settled.isFullyPaid).toBe(true);
  });

  it("gates guest Wi-Fi password strictly behind confirmed table sessions", () => {
    process.env.AUTH_SECRET =
      process.env.AUTH_SECRET || "tableos_unit_test_secret_key_1234";
    const encrypted = encryptText("SpicePass@2026");

    expect(isSessionWifiUnlocked("OPEN_UNVERIFIED")).toBe(false);
    expect(isSessionWifiUnlocked("CLOSED")).toBe(false);
    expect(isSessionWifiUnlocked("CONFIRMED_ACTIVE")).toBe(true);
    expect(isSessionWifiUnlocked("PAYMENT_REQUESTED")).toBe(true);

    const locked = resolveGuestWifi("OPEN_UNVERIFIED", "SpiceGuest", encrypted);
    expect(locked.configured).toBe(true);
    expect(locked.unlocked).toBe(false);
    expect(locked.password).toBeNull();

    const closed = resolveGuestWifi("CLOSED", "SpiceGuest", encrypted);
    expect(closed.unlocked).toBe(false);
    expect(closed.password).toBeNull();

    const unlocked = resolveGuestWifi("CONFIRMED_ACTIVE", "SpiceGuest", encrypted);
    expect(unlocked.unlocked).toBe(true);
    expect(unlocked.ssid).toBe("SpiceGuest");
    expect(unlocked.password).toBe("SpicePass@2026");
  });

  it("validates payment requests, staff settlements, and guest reviews", () => {
    expect(
      guestPaymentRequestSchema.safeParse({
        slug: "spice-garden",
        qrToken: "tb_1234567890",
        sessionToken: "ses_1234567890",
        method: "PHYSICAL_CASH",
      }).success,
    ).toBe(true);

    expect(
      guestPaymentRequestSchema.safeParse({
        slug: "spice-garden",
        qrToken: "tb_1234567890",
        sessionToken: "ses_1234567890",
        method: "CRYPTO",
      }).success,
    ).toBe(false);

    expect(
      staffPaymentActionSchema.safeParse({
        status: "PAID",
        closeSession: true,
      }).success,
    ).toBe(true);

    expect(
      guestReviewSchema.safeParse({
        slug: "spice-garden",
        qrToken: "tb_1234567890",
        sessionToken: "ses_1234567890",
        rating: 5,
        comment: "Great kacchi!",
        customerName: "Arif",
        customerPhone: "01700000000",
      }).success,
    ).toBe(true);

    expect(
      guestReviewSchema.safeParse({
        slug: "spice-garden",
        qrToken: "tb_1234567890",
        sessionToken: "ses_1234567890",
        rating: 6,
      }).success,
    ).toBe(false);
  });
});
