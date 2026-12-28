import { describe, expect, it } from "vitest";
import { GUEST_COPY, guestError } from "@/lib/guest-copy";

describe("guestError", () => {
  const soldOut = '"Mutton Kacchi" is currently out of stock.';

  it("names the sold out dish and the way out in both languages", () => {
    expect(guestError(soldOut, "en", "x")).toContain("Remove it from the cart");
    expect(guestError(soldOut, "bn", "x")).toContain('"Mutton Kacchi" এখন শেষ');
  });

  it("never shows an English message to a Bangla reader", () => {
    expect(guestError("Invalid order payload", "bn", "আবার চেষ্টা করুন।")).toBe(
      "আবার চেষ্টা করুন।",
    );
    expect(guestError("Please wait 30s.", "bn", "x")).toContain("30 সেকেন্ড");
  });

  it("falls back when the API sends nothing useful", () => {
    expect(guestError(undefined, "en", "Try again.")).toBe("Try again.");
  });
});

describe("GUEST_COPY", () => {
  it("has the same entries in both languages", () => {
    expect(Object.keys(GUEST_COPY.bn)).toEqual(Object.keys(GUEST_COPY.en));
    expect(Object.keys(GUEST_COPY.bn.status)).toEqual(
      Object.keys(GUEST_COPY.en.status),
    );
  });
});
