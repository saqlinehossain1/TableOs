import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site-url";

/** Work screens, and the table menus: opening one starts a visit at a table. */
const PRIVATE = ["/m/", "/api/", "/admin", "/staff", "/kitchen", "/super-admin"];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: PRIVATE },
    sitemap: new URL("/sitemap.xml", siteUrl()).href,
  };
}
