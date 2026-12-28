import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** Two requests at the same moment: the database let only the first one in. */
export function isDuplicate(error: unknown): boolean {
  const { code, cause } = error as { code?: string; cause?: { code?: string } };
  return (cause?.code ?? code) === "23505";
}

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

/** Postgres answers with an error when it is asked for any other kind of id. */
export function isUuid(value: string): boolean {
  return UUID.test(value);
}

/** Postgres cannot store this character and answers with an error. */
export function hasNul(...values: string[]): boolean {
  return values.some((value) => value.includes("\0"));
}

/**
 * The host adds the real address at the end of this list. Whatever stands
 * before it came with the request, so the visitor could have written it.
 */
export function getClientIp(headers: Headers): string {
  // Netlify promises only this header. Anywhere else a visitor could send it.
  if (process.env.ON_NETLIFY === "true") {
    return headers.get("x-nf-client-connection-ip")?.trim() || "unknown";
  }
  const forwarded = headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",").at(-1)?.trim() || "unknown";
  }
  return headers.get("x-real-ip")?.trim() || "unknown";
}
