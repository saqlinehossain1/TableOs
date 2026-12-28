import { createHash } from "crypto";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { menuItems, restaurants } from "@/db/schema";
import { readDataPhoto } from "@/lib/photos";

const uuidSchema = z.string().uuid();

/** A dish photo or a logo. Both are on the public menu, so no sign-in. */
export async function GET(
  request: Request,
  context: { params: Promise<{ kind: string; id: string }> },
) {
  const { kind, id } = await context.params;
  const notFound = () =>
    new Response(null, { status: 404, headers: { "Cache-Control": "no-store" } });
  if (!uuidSchema.safeParse(id).success) return notFound();

  const db = getDb();
  let stored: string | null | undefined;
  if (kind === "dish") {
    [{ stored } = { stored: null }] = await db
      .select({ stored: menuItems.imageUrl })
      .from(menuItems)
      .where(eq(menuItems.id, id));
  } else if (kind === "logo") {
    [{ stored } = { stored: null }] = await db
      .select({ stored: restaurants.logoUrl })
      .from(restaurants)
      .where(eq(restaurants.id, id));
  }

  const photo = readDataPhoto(stored ?? null);
  if (!stored || !photo) return notFound();

  const version = createHash("md5").update(stored).digest("hex").slice(0, 12);
  const isCurrent = new URL(request.url).searchParams.get("v") === version;
  return new Response(photo.bytes, {
    headers: {
      "Content-Type": photo.type,
      "Cache-Control": isCurrent
        ? "public, max-age=31536000, immutable"
        : "public, max-age=60",
      // An SVG can carry a script. Opened on its own, it must not run here.
      "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; sandbox",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
