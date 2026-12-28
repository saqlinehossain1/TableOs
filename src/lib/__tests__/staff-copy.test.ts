import { describe, expect, it } from "vitest";
import { adminError } from "@/components/ui/admin-parts";
import { ADMIN_COPY, formatDay } from "@/lib/admin-copy";
import { KITCHEN_COPY, ticketTiming } from "@/lib/kitchen-copy";
import { STAFF_COPY, staffError, waitedFor } from "@/lib/staff-copy";
import { AUTH_COPY, lockMinutes } from "@/lib/auth-copy";
import { describeLog, SUPER_COPY } from "@/lib/super-copy";
import { WAITER_COPY } from "@/lib/waiter-copy";

const t = STAFF_COPY.en;
const start = "2026-01-01T10:00:00.000Z";
const after = (minutes: number) => Date.parse(start) + minutes * 60_000;

/** Every path to a text, so a missing translation shows up by name. */
function paths(value: unknown, at = ""): string[] {
  if (typeof value !== "object" || value === null) return [at];
  return Object.entries(value).flatMap(([key, child]) =>
    paths(child, `${at}.${key}`),
  );
}

describe("waitedFor", () => {
  it("counts minutes, then hours", () => {
    expect(waitedFor(start, after(0.5), t)).toBe("Just now");
    expect(waitedFor(start, after(59), t)).toBe("59 min");
    expect(waitedFor(start, after(135), t)).toBe("2 h 15 min");
  });

  it("does not go negative when the clocks differ", () => {
    expect(waitedFor(start, after(-3), t)).toBe("Just now");
  });
});

describe("ticketTiming", () => {
  const order = { confirmedAt: start, createdAt: start, estimatedPrepMins: 30 };

  it("is late only after the time promised for that order", () => {
    expect(ticketTiming(order, after(30)).lateBy).toBe(0);
    expect(ticketTiming(order, after(42)).lateBy).toBe(12);
  });

  it("uses 15 minutes when nobody promised a time", () => {
    const open = { ...order, estimatedPrepMins: null };
    expect(ticketTiming(open, after(20))).toEqual({ promised: 15, lateBy: 5 });
  });
});

describe("staffError", () => {
  it("says what happened for each kind of failure", () => {
    expect(staffError(401, t)).toBe(t.signedOut);
    expect(staffError(403, t)).toBe(t.notAllowed);
    expect(staffError(409, t)).toBe(t.changed);
    expect(staffError(500, t)).toBe(t.failed);
  });
});

describe("adminError", () => {
  const admin = ADMIN_COPY.en;

  it("prefers the words of the form that sent the request", () => {
    expect(adminError(409, admin, t, { 409: "Taken" })).toBe("Taken");
    expect(adminError(409, admin, t)).toBe(t.failed);
  });

  it("tells a lost connection from a refused request", () => {
    expect(adminError(0, admin, t)).toBe(t.networkFailed);
    expect(adminError(401, admin, t)).toBe(admin.error.signedOut);
    expect(adminError(400, admin, t)).toBe(admin.error.invalid);
  });
});

describe("formatDay", () => {
  it("keeps the day of the key in every time zone, with 0-9 digits in Bangla", () => {
    expect(formatDay("2026-01-05", "en")).toContain("5");
    expect(formatDay("2026-01-05", "bn")).toContain("5");
  });
});

describe("describeLog", () => {
  const words = SUPER_COPY.en;
  const saved = (previousStatus: string) => ({
    action: "RESTAURANT_UPDATED",
    metadata: JSON.stringify({ previousStatus, nextStatus: "ACTIVE", plan: "PRO", maxTables: 20 }),
  });

  it("tells a new plan from a restaurant that was turned on again", () => {
    expect(describeLog(saved("ACTIVE"), words)).toBe(
      "Plan or table limit saved: Pro, up to 20 tables",
    );
    expect(describeLog(saved("SUSPENDED"), words)).toBe("Turned on again");
  });

  it("still says something when the details are missing or unknown", () => {
    const empty = { action: "RESTAURANT_UPDATED", metadata: null };
    expect(describeLog(empty, words)).toBe("Plan or table limit saved");
    expect(describeLog({ action: "NEW_KIND", metadata: "not json" }, words)).toBe("NEW_KIND");
    expect(describeLog({ action: "NEW_KIND", metadata: "null" }, words)).toBe("NEW_KIND");
  });
});

describe("lockMinutes", () => {
  it("turns the seconds in the server text into whole minutes", () => {
    expect(lockMinutes("Too many PIN attempts. Locked for 595s.")).toBe(10);
    expect(lockMinutes("Too many signup attempts. Try again in 5s.")).toBe(1);
    expect(lockMinutes(undefined)).toBe(1);
  });
});

describe("translations", () => {
  it("cover the same texts in both languages", () => {
    expect(paths(STAFF_COPY.bn)).toEqual(paths(STAFF_COPY.en));
    expect(paths(WAITER_COPY.bn)).toEqual(paths(WAITER_COPY.en));
    expect(paths(KITCHEN_COPY.bn)).toEqual(paths(KITCHEN_COPY.en));
    expect(paths(ADMIN_COPY.bn)).toEqual(paths(ADMIN_COPY.en));
    expect(paths(SUPER_COPY.bn)).toEqual(paths(SUPER_COPY.en));
    expect(paths(AUTH_COPY.bn)).toEqual(paths(AUTH_COPY.en));
  });
});
