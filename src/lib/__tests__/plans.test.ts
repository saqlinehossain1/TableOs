import { describe, expect, it } from "vitest";
import {
  addMonth,
  daysLeft,
  effectiveStatus,
  endAfterPayment,
  planForTables,
  trialEnd,
} from "../plans";

const at = (text: string) => new Date(`${text}T06:00:00Z`);
const day = (date: Date) => date.toISOString().slice(0, 10);
const now = at("2026-03-10");

describe("plan dates", () => {
  it("adds a calendar month and stays inside short months", () => {
    expect(day(addMonth(at("2026-03-10")))).toBe("2026-04-10");
    expect(day(addMonth(at("2026-01-31")))).toBe("2026-02-28");
    expect(day(addMonth(at("2026-12-15")))).toBe("2027-01-15");
  });

  it("gives a trial 14 days", () => {
    expect(day(trialEnd(now))).toBe("2026-03-24");
  });

  it("keeps the days that are left when paying early", () => {
    const endsAt = at("2026-03-15");
    expect(day(endAfterPayment({ plan: "BASIC", endsAt }, "BASIC", now))).toBe("2026-04-15");
    expect(day(endAfterPayment({ plan: "TRIAL", endsAt }, "PRO", now))).toBe("2026-04-15");
  });

  it("carries paid days over at their value when the plan changes", () => {
    const endsAt = at("2026-03-24"); // 14 days: worth 6 Pro days, or 14 to 32.67 the other way
    expect(day(endAfterPayment({ plan: "BASIC", endsAt }, "PRO", now))).toBe("2026-04-16");
    expect(day(endAfterPayment({ plan: "PRO", endsAt }, "BASIC", now))).toBe("2026-05-12");
  });

  it("counts from the old end in the extra days, and from today after them", () => {
    const pay = (end: string) =>
      day(endAfterPayment({ plan: "BASIC", endsAt: at(end) }, "BASIC", now));
    expect(pay("2026-03-08")).toBe("2026-04-08");
    expect(pay("2026-02-01")).toBe("2026-04-10");
    expect(day(endAfterPayment({ plan: "BASIC", endsAt: null }, "BASIC", now))).toBe("2026-04-10");
  });
});

describe("effectiveStatus", () => {
  const status = (subscriptionStatus: string, end: string | null) =>
    effectiveStatus({ subscriptionStatus, planEndsAt: end ? at(end) : null }, now);

  it("stops an active restaurant only after the three extra days", () => {
    expect(status("ACTIVE", "2026-03-07")).toBe("ACTIVE");
    expect(status("ACTIVE", "2026-03-06")).toBe("SUSPENDED");
    expect(status("ACTIVE", null)).toBe("ACTIVE");
    expect(status("PENDING_APPROVAL", "2026-01-01")).toBe("PENDING_APPROVAL");
  });
});

it("counts days and picks a plan by tables", () => {
  expect(daysLeft(at("2026-03-11"), now)).toBe(1);
  expect(daysLeft(at("2026-03-10"), now)).toBe(0);
  expect(planForTables(25)).toBe("BASIC");
  expect(planForTables(26)).toBe("PRO");
});
