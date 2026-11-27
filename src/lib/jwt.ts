import { SignJWT, jwtVerify } from "jose";

export const SESSION_COOKIE_NAME = "tableos_session";
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7; // 7 days

export type SessionPayload = {
  sessionType: "ACCOUNT" | "STAFF_PIN";
  accountId?: string;
  staffId?: string;
  restaurantId?: string;
  globalRole?: "SUPER_ADMIN" | "USER";
  restaurantRole?: "OWNER" | "MANAGER" | "WAITER" | "KITCHEN";
  name: string;
  impersonatedByAccountId?: string;
  impersonatorName?: string;
};

function getJwtSecretKey(): Uint8Array {
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.length < 16) {
    throw new Error(
      "AUTH_SECRET must be configured with at least 16 characters.",
    );
  }
  return new TextEncoder().encode(secret);
}

export async function signSessionToken(
  payload: SessionPayload,
): Promise<string> {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_MAX_AGE_SECONDS}s`)
    .sign(getJwtSecretKey());
}

export async function verifySessionToken(
  token: string,
): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getJwtSecretKey(), {
      algorithms: ["HS256"],
    });
    if (
      payload.sessionType !== "ACCOUNT" &&
      payload.sessionType !== "STAFF_PIN"
    ) {
      return null;
    }
    if (typeof payload.name !== "string") {
      return null;
    }
    return {
      sessionType: payload.sessionType,
      accountId:
        typeof payload.accountId === "string" ? payload.accountId : undefined,
      staffId: typeof payload.staffId === "string" ? payload.staffId : undefined,
      restaurantId:
        typeof payload.restaurantId === "string"
          ? payload.restaurantId
          : undefined,
      globalRole:
        payload.globalRole === "SUPER_ADMIN" || payload.globalRole === "USER"
          ? payload.globalRole
          : undefined,
      restaurantRole:
        payload.restaurantRole === "OWNER" ||
        payload.restaurantRole === "MANAGER" ||
        payload.restaurantRole === "WAITER" ||
        payload.restaurantRole === "KITCHEN"
          ? payload.restaurantRole
          : undefined,
      name: payload.name,
      impersonatedByAccountId:
        typeof payload.impersonatedByAccountId === "string"
          ? payload.impersonatedByAccountId
          : undefined,
      impersonatorName:
        typeof payload.impersonatorName === "string"
          ? payload.impersonatorName
          : undefined,
    };
  } catch {
    return null;
  }
}
