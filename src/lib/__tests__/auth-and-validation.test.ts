import { beforeEach, describe, expect, it } from "vitest";
import { resolveRedirectPath, type VerifiedSession } from "../auth";
import { decryptText, encryptText } from "../crypto";
import { signSessionToken, verifySessionToken } from "../jwt";
import { checkRateLimit, resetRateLimitForTest } from "../rate-limit";
import {
  createStaffSchema,
  registerRestaurantSchema,
  slugifyRestaurantName,
  staffPinLoginSchema,
  updateRestaurantProfileSchema,
} from "../validation";

describe("validation schemas and slugify", () => {
  it("slugifies restaurant names cleanly", () => {
    expect(slugifyRestaurantName("Spice Garden Dhaka!")).toBe(
      "spice-garden-dhaka",
    );
    expect(slugifyRestaurantName("  Cafe  101 --- Gulshan  ")).toBe(
      "cafe-101-gulshan",
    );
  });

  it("validates 4-digit staff PINs strictly", () => {
    expect(
      staffPinLoginSchema.safeParse({
        pin: "4829",
      }).success,
    ).toBe(true);
    expect(
      staffPinLoginSchema.safeParse({
        pin: "482",
      }).success,
    ).toBe(false);
    expect(
      createStaffSchema.safeParse({
        name: "Karim",
        role: "WAITER",
        pin: "12ab",
      }).success,
    ).toBe(false);
  });

  it("validates restaurant registration payload", () => {
    const valid = registerRestaurantSchema.safeParse({
      restaurantName: "Dhaka Kitchen",
      slug: "dhaka-kitchen",
      phone: "01711223344",
      address: "Banani Road 11",
      ownerName: "Tariq",
      email: "tariq@example.com",
      password: "Password123!",
    });
    expect(valid.success).toBe(true);
  });
});

describe("JWT session signing and verification", () => {
  beforeEach(() => {
    process.env.AUTH_SECRET = "test-secret-key-at-least-32-characters-long";
  });

  it("signs and verifies a valid session token", async () => {
    const token = await signSessionToken({
      sessionType: "STAFF_PIN",
      staffId: "staff-1",
      deviceId: "device-1",
      restaurantId: "rest-1",
      restaurantRole: "WAITER",
      name: "Karim",
    });

    const verified = await verifySessionToken(token);
    expect(verified).not.toBeNull();
    expect(verified?.sessionType).toBe("STAFF_PIN");
    expect(verified?.restaurantRole).toBe("WAITER");
    expect(verified?.name).toBe("Karim");
    expect(verified?.deviceId).toBe("device-1");
  });

  it("rejects tampered tokens", async () => {
    const token = await signSessionToken({
      sessionType: "ACCOUNT",
      accountId: "acc-1",
      globalRole: "SUPER_ADMIN",
      name: "Admin",
    });
    const tampered = `${token.slice(0, -4)}zzzz`;
    expect(await verifySessionToken(tampered)).toBeNull();
  });
});

describe("rate limiter", () => {
  beforeEach(() => {
    resetRateLimitForTest();
  });

  it("blocks requests beyond the configured limit", () => {
    const now = 1_000_000;
    expect(checkRateLimit("pin:1.1.1.1", 3, 60_000, now).allowed).toBe(true);
    expect(checkRateLimit("pin:1.1.1.1", 3, 60_000, now + 100).allowed).toBe(
      true,
    );
    expect(checkRateLimit("pin:1.1.1.1", 3, 60_000, now + 200).allowed).toBe(
      true,
    );

    const blocked = checkRateLimit("pin:1.1.1.1", 3, 60_000, now + 300);
    expect(blocked.allowed).toBe(false);
    expect(blocked.remaining).toBe(0);

    // Resets after window elapses
    expect(checkRateLimit("pin:1.1.1.1", 3, 60_000, now + 61_000).allowed).toBe(
      true,
    );
  });
});

describe("resolveRedirectPath", () => {
  const baseRestaurant = {
    id: "r1",
    name: "Test",
    slug: "test",
    phone: "01700000000",
    address: "Dhaka",
    accentColor: "#EA580C",
    logoUrl: null,
    subscriptionPlan: "TRIAL" as const,
    maxTables: 10,
    planEndsAt: null,
    planOver: false,
  };

  it("routes super admin to /super-admin", () => {
    const session: VerifiedSession = {
      kind: "SUPER_ADMIN",
      account: { id: "a1", email: "a@b.com", fullName: "Boss" },
    };
    expect(resolveRedirectPath(session)).toBe("/super-admin");
  });

  it("routes pending or suspended restaurants to status gates", () => {
    const pending: VerifiedSession = {
      kind: "RESTAURANT_STAFF",
      account: null,
      staff: { id: "s1", name: "Owner", role: "OWNER" },
      restaurant: { ...baseRestaurant, subscriptionStatus: "PENDING_APPROVAL" },
    };
    const suspended: VerifiedSession = {
      ...pending,
      restaurant: { ...baseRestaurant, subscriptionStatus: "SUSPENDED" },
    };

    expect(resolveRedirectPath(pending)).toBe("/pending-approval");
    expect(resolveRedirectPath(suspended)).toBe("/suspended");
  });

  it("routes active staff to their role portal", () => {
    const waiter: VerifiedSession = {
      kind: "RESTAURANT_STAFF",
      account: null,
      staff: { id: "s2", name: "Hasan", role: "WAITER" },
      restaurant: { ...baseRestaurant, subscriptionStatus: "ACTIVE" },
    };
    const kitchen: VerifiedSession = {
      ...waiter,
      staff: { id: "s3", name: "Chef", role: "KITCHEN" },
    };
    const owner: VerifiedSession = {
      ...waiter,
      staff: { id: "s1", name: "Owner", role: "OWNER" },
    };

    expect(resolveRedirectPath(waiter)).toBe("/staff");
    expect(resolveRedirectPath(kitchen)).toBe("/kitchen");
    expect(resolveRedirectPath(owner)).toBe("/admin");
  });
});

describe("AES-256-GCM symmetric encryption", () => {
  beforeEach(() => {
    process.env.AUTH_SECRET = "test-secret-key-at-least-32-characters-long";
  });

  it("encrypts and decrypts PINs and Wi-Fi passwords accurately", () => {
    const encryptedPin = encryptText("4829");
    expect(encryptedPin).not.toContain("4829");
    expect(decryptText(encryptedPin)).toBe("4829");

    const encryptedWifi = encryptText("SpiceGarden@2026");
    expect(decryptText(encryptedWifi)).toBe("SpiceGarden@2026");
  });

  it("returns null on tampered ciphertext", () => {
    const encrypted = encryptText("1234");
    const tampered = `${encrypted.slice(0, -2)}ff`;
    expect(decryptText(tampered)).toBeNull();
  });

  it("validates restaurant code updates in settings schema", () => {
    expect(
      updateRestaurantProfileSchema.safeParse({ slug: "spice-dhaka-01" })
        .success,
    ).toBe(true);
    expect(
      updateRestaurantProfileSchema.safeParse({ slug: "ab" }).success,
    ).toBe(false);
    expect(
      updateRestaurantProfileSchema.safeParse({ slug: "bad code!" }).success,
    ).toBe(false);
  });
});
