import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV === "development";

/**
 * What a page may load. Next puts small scripts into the page itself, so inline
 * scripts have to stay allowed. Menu photos can come from any https address.
 */
const contentSecurityPolicy = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https:",
  "font-src 'self' data:",
  "media-src 'self' data: blob:",
  `connect-src 'self'${isDev ? " ws:" : ""}`,
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // Netlify sets NETLIFY only while it builds, so the answer is kept in the build.
  env: { ON_NETLIFY: process.env.NETLIFY === "true" ? "true" : "" },
  headers: async () => [
    {
      // Photos send their own, stricter policy.
      source: "/((?!api/photos/).*)",
      headers: [{ key: "Content-Security-Policy", value: contentSecurityPolicy }],
    },
    {
      // Each address belongs to one table, and opening it starts a visit there.
      source: "/m/:path*",
      headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
    },
    {
      source: "/(.*)",
      headers: [
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "X-Frame-Options", value: "DENY" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        {
          key: "Strict-Transport-Security",
          value: "max-age=31536000",
        },
        {
          key: "Permissions-Policy",
          value: "camera=(), microphone=(), geolocation=(), payment=()",
        },
      ],
    },
  ],
};

export default nextConfig;
