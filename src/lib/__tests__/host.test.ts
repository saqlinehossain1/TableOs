import { afterEach, describe, expect, it, vi } from "vitest";
import { siteUrl } from "../site-url";
import { getClientIp } from "../utils";

afterEach(() => vi.unstubAllEnvs());

const headers = new Headers({
  "x-forwarded-for": "1.1.1.1, 203.0.113.7",
  "x-nf-client-connection-ip": "198.51.100.4",
});

describe("address of the visitor", () => {
  it("takes Netlify's own header on Netlify", () => {
    vi.stubEnv("ON_NETLIFY", "true");
    expect(getClientIp(headers)).toBe("198.51.100.4");
  });

  it("does not believe that header anywhere else", () => {
    vi.stubEnv("ON_NETLIFY", "");
    expect(getClientIp(headers)).toBe("203.0.113.7");
  });

  it("never falls back to a list the visitor can write on Netlify", () => {
    vi.stubEnv("ON_NETLIFY", "true");
    expect(getClientIp(new Headers({ "x-forwarded-for": "1.1.1.1" }))).toBe("unknown");
  });
});

describe("address of the site", () => {
  it("uses SITE_URL first, then the address Netlify gives", () => {
    vi.stubEnv("VERCEL_PROJECT_PRODUCTION_URL", "");
    vi.stubEnv("ON_NETLIFY", "true");
    vi.stubEnv("URL", "https://example.netlify.app");
    vi.stubEnv("SITE_URL", "");
    expect(siteUrl().href).toBe("https://example.netlify.app/");
    vi.stubEnv("SITE_URL", "https://example.com");
    expect(siteUrl().href).toBe("https://example.com/");
  });
});

describe("address of the database", () => {
  it("never shows the password when the address is broken", async () => {
    vi.stubEnv("DATABASE_URL", '"postgresql://user:hidden-word@example.com/db"');
    const { getDb } = await import("@/db");
    expect(getDb).toThrow(/without quotes/);
    expect(getDb).not.toThrow(/hidden-word/);
  });
});
