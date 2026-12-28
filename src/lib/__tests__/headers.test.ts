import { describe, expect, it } from "vitest";
import nextConfig from "../../../next.config";

describe("security headers", () => {
  it("go out with every page", async () => {
    const rules = (await nextConfig.headers?.()) ?? [];
    const sent = Object.fromEntries(
      rules.flatMap((rule) => rule.headers.map((h) => [h.key.toLowerCase(), h.value])),
    );
    expect(sent["content-security-policy"]).toContain("frame-ancestors 'none'");
    expect(sent["content-security-policy"]).toContain("object-src 'none'");
    expect(sent["x-content-type-options"]).toBe("nosniff");
    expect(sent["x-frame-options"]).toBe("DENY");
    expect(sent["strict-transport-security"]).toMatch(/max-age=\d{8}/);
    expect(sent["referrer-policy"]).toBeTruthy();
  });
});
