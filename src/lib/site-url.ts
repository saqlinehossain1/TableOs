/** The public address of this site, for places that need a full link. */
export function siteUrl(): URL {
  const host = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  return new URL(
    process.env.SITE_URL || (host ? `https://${host}` : "http://localhost:3000"),
  );
}
