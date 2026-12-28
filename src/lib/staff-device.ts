import { createHash, randomBytes } from "crypto";
import { and, eq, isNotNull, isNull, or } from "drizzle-orm";
import { cookies } from "next/headers";
import { getDb } from "@/db";
import { restaurants, staffDevices, staffMembers } from "@/db/schema";
import { effectiveStatus } from "@/lib/plans";

export const DEVICE_COOKIE_NAME = "tableos_device";
/** Browsers keep a cookie for 400 days at most. Each sign-in starts the count again. */
const DEVICE_MAX_AGE_SECONDS = 60 * 60 * 24 * 400;
export const LINK_MINUTES = 15;

/** Codes and tokens are long and random, so a plain hash is enough to store. */
export const hashDeviceSecret = (value: string) =>
  createHash("sha256").update(value).digest("hex");

export const newDeviceSecret = () => randomBytes(24).toString("base64url");

/** A name the owner can recognise in the list, such as "iPhone" or "Android". */
export function deviceLabel(userAgent: string | null): string {
  const ua = userAgent ?? "";
  if (/iPhone/.test(ua)) return "iPhone";
  if (/iPad/.test(ua)) return "iPad";
  if (/Android/.test(ua)) return /Mobile/.test(ua) ? "Android phone" : "Android tablet";
  if (/Windows/.test(ua)) return "Windows computer";
  if (/Macintosh/.test(ua)) return "Mac or iPad";
  return "";
}

export async function setDeviceCookie(token: string): Promise<void> {
  (await cookies()).set(DEVICE_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: DEVICE_MAX_AGE_SECONDS,
  });
}

export async function readDeviceToken(): Promise<string | null> {
  return (await cookies()).get(DEVICE_COOKIE_NAME)?.value ?? null;
}

/** The device behind this browser, or null when it is not linked (any more). */
export async function findDevice(token: string | null) {
  if (!token) return null;
  const [device] = await getDb()
    .select({
      id: staffDevices.id,
      staffId: staffDevices.staffId,
      staffName: staffMembers.name,
      restaurantId: restaurants.id,
      restaurantName: restaurants.name,
      subscriptionStatus: restaurants.subscriptionStatus,
      planEndsAt: restaurants.planEndsAt,
    })
    .from(staffDevices)
    .innerJoin(restaurants, eq(staffDevices.restaurantId, restaurants.id))
    .leftJoin(staffMembers, eq(staffDevices.staffId, staffMembers.id))
    .where(
      and(
        eq(staffDevices.tokenHash, hashDeviceSecret(token)),
        isNotNull(staffDevices.linkedAt),
        // Someone whose access is off has no working phone either.
        or(isNull(staffDevices.staffId), eq(staffMembers.isActive, true)),
      ),
    )
    .limit(1);
  return device
    ? { ...device, subscriptionStatus: effectiveStatus(device) }
    : null;
}

export type StaffDeviceItem = {
  id: string;
  staffId: string | null;
  label: string;
  linkedAt: string;
  lastUsedAt: string | null;
};

export async function listDevices(restaurantId: string): Promise<StaffDeviceItem[]> {
  const rows = await getDb()
    .select({
      id: staffDevices.id,
      staffId: staffDevices.staffId,
      label: staffDevices.label,
      linkedAt: staffDevices.linkedAt,
      lastUsedAt: staffDevices.lastUsedAt,
    })
    .from(staffDevices)
    .where(
      and(
        eq(staffDevices.restaurantId, restaurantId),
        isNotNull(staffDevices.linkedAt),
      ),
    )
    .orderBy(staffDevices.linkedAt);
  return rows.flatMap((row) =>
    row.linkedAt
      ? [
          {
            ...row,
            linkedAt: row.linkedAt.toISOString(),
            lastUsedAt: row.lastUsedAt?.toISOString() ?? null,
          },
        ]
      : [],
  );
}
