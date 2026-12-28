import { describe, expect, it } from "vitest";
import {
  calculateSessionBill,
  splitAmountEqually,
} from "../guest-experience";
import {
  aggregatePaidPaymentsReport,
  resolvePeriodBounds,
} from "../sales-analytics";

describe("Step 6 bill split and paid-only sales analytics", () => {
  it("splits bill equally with exact remainder distribution", () => {
    const shares = splitAmountEqually(1000, 3);
    expect(shares).toHaveLength(3);
    const sum = shares.reduce((a, b) => a + b, 0);
    expect(Math.round(sum * 100) / 100).toBe(1000);
    expect(shares[0]).toBe(333.34);
    expect(shares[1]).toBe(333.33);
    expect(shares[2]).toBe(333.33);
  });

  it("tracks availableToRequest cleanly across multiple friend split payments", () => {
    const summary = calculateSessionBill(
      [
        {
          status: "SERVED",
          subtotal: "1000.00",
          taxAmount: "50.00",
          totalAmount: "1050.00",
        },
      ],
      [
        { status: "PAID", amount: "350.00" },
        { status: "REQUESTED", amount: "350.00" },
      ],
    );

    expect(summary.totalAmount).toBe(1050);
    expect(summary.paidAmount).toBe(350);
    expect(summary.pendingRequestedAmount).toBe(350);
    expect(summary.remainingDue).toBe(700);
    expect(summary.availableToRequest).toBe(350);
    expect(summary.isFullyPaid).toBe(false);
  });

  it("computes paid-only restaurant sales report and period bounds accurately", () => {
    const dayBounds = resolvePeriodBounds("day", "2026-11-27");
    expect(dayBounds.start?.toISOString()).toBe("2026-11-27T00:00:00.000Z");
    expect(dayBounds.end?.toISOString()).toBe("2026-11-28T00:00:00.000Z");

    const monthBounds = resolvePeriodBounds("month", "2026-11");
    expect(monthBounds.start?.toISOString()).toBe("2026-11-01T00:00:00.000Z");
    expect(monthBounds.end?.toISOString()).toBe("2026-12-01T00:00:00.000Z");

    // The database has no such dates, so today and this month are shown.
    const today = new Date().toISOString();
    expect(resolvePeriodBounds("month", "9999-99").normalizedFilter).toBe(today.slice(0, 7));
    expect(resolvePeriodBounds("month", "2026-13").normalizedFilter).toBe(today.slice(0, 7));
    expect(resolvePeriodBounds("day", "9999-12-31").normalizedFilter).toBe(today.slice(0, 10));

    const allBounds = resolvePeriodBounds("all");
    expect(allBounds.start).toBeNull();
    expect(allBounds.end).toBeNull();

    const report = aggregatePaidPaymentsReport(
      [
        {
          id: "p1",
          tableLabel: "Table 1",
          method: "PHYSICAL_CASH",
          amount: 450,
          gatewayRef: null,
          confirmedByName: "Karim",
          paidAt: new Date("2026-11-27T12:00:00.000Z"),
        },
        {
          id: "p2",
          tableLabel: "Table 4",
          method: "ONLINE_MFS",
          amount: 800,
          gatewayRef: "BKX8891",
          confirmedByName: "Karim",
          paidAt: new Date("2026-11-27T13:15:00.000Z"),
        },
      ],
      "day",
      "2026-11-27",
    );

    expect(report.totalSales).toBe(1250);
    expect(report.paidTransactionsCount).toBe(2);
    expect(report.averageTicket).toBe(625);
    expect(report.byMethod.PHYSICAL_CASH.total).toBe(450);
    expect(report.byMethod.ONLINE_MFS.total).toBe(800);
    expect(report.dailyTrend).toHaveLength(1);
    expect(report.dailyTrend[0]?.total).toBe(1250);
  });
});
