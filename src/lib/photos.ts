import { type AnyColumn, type SQL, sql } from "drizzle-orm";
import { menuItems, restaurants } from "@/db/schema";

/**
 * Uploaded photos are kept in the database as text. Guest pages get a short
 * address for them, so the page opens first and each photo is fetched once and
 * then kept by the phone. The address changes when the photo does.
 */
function photoUrl(kind: "dish" | "logo", id: AnyColumn, photo: AnyColumn): SQL<string | null> {
  const start = sql.raw(`'/api/photos/${kind}/'`);
  return sql<string | null>`case when ${photo} like 'data:%'
    then ${start} || ${id} || '?v=' || left(md5(${photo}), 12)
    else ${photo} end`;
}

export const menuPhotoUrl = photoUrl("dish", menuItems.id, menuItems.imageUrl);
export const logoPhotoUrl = photoUrl("logo", restaurants.id, restaurants.logoUrl);

const PHOTO_TYPES = [
  "image/png",
  "image/jpeg",
  "image/jpg",
  "image/webp",
  "image/gif",
  "image/avif",
  "image/svg+xml",
];

/** Null for anything that is not a picture, so it is never served as one. */
export function readDataPhoto(value: string | null) {
  const match = /^data:([a-z/+]+)((?:;[^,;]+)*),([\s\S]*)$/i.exec(value ?? "");
  if (!match) return null;
  const type = match[1].toLowerCase();
  if (!PHOTO_TYPES.includes(type)) return null;
  try {
    const bytes = /;base64$/i.test(match[2])
      ? Buffer.from(match[3], "base64")
      : Buffer.from(decodeURIComponent(match[3]), "utf8");
    return { type, bytes: new Uint8Array(bytes) };
  } catch {
    return null;
  }
}
