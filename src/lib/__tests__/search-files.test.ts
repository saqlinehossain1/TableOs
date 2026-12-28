import { afterEach, describe, expect, it, vi } from "vitest";
import nextConfig from "../../../next.config";
import robots from "@/app/robots";
import sitemap from "@/app/sitemap";

describe("what search engines may see", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("lists the public pages with the real address", () => {
    vi.stubEnv("SITE_URL", "https://example.com/");
    expect(sitemap().map((page) => page.url)).toEqual([
      "https://example.com/",
      "https://example.com/register",
      "https://example.com/privacy",
      "https://example.com/terms",
    ]);
    expect(robots().sitemap).toBe("https://example.com/sitemap.xml");
  });

  it("keeps table menus and work screens out", async () => {
    const { rules } = robots();
    const { disallow } = Array.isArray(rules) ? rules[0] : rules;
    for (const path of ["/m/", "/api/", "/admin", "/staff", "/kitchen", "/super-admin"]) {
      expect(disallow).toContain(path);
    }
    const table = (await nextConfig.headers?.())?.find((rule) => rule.source === "/m/:path*");
    expect(table?.headers).toContainEqual({ key: "X-Robots-Tag", value: "noindex, nofollow" });
  });
});
