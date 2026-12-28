import { describe, expect, it } from "vitest";
import { formatTaka, readableInk } from "@/lib/money";

describe("formatTaka", () => {
  it("shows paisa only when there are some", () => {
    expect(formatTaka(1250)).toBe("৳1,250");
    expect(formatTaka(300.5)).toBe("৳300.50");
    expect(formatTaka(0)).toBe("৳0");
  });

  it("rounds away floating point noise and groups lakhs", () => {
    expect(formatTaka(0.1 + 0.2)).toBe("৳0.30");
    expect(formatTaka(1234567)).toBe("৳12,34,567");
  });
});

describe("readableInk", () => {
  it("uses dark text on light accents and light text on dark ones", () => {
    expect(readableInk("#FACC15")).toBe("#1c211e");
    expect(readableInk("#264B39")).toBe("#f6f5f1");
  });

  it("falls back to light text when the colour is not a hex value", () => {
    expect(readableInk("tomato")).toBe("#f6f5f1");
  });
});
