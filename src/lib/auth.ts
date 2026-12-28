import { createHmac } from "crypto";
import bcrypt from "bcryptjs";
import { and, eq, isNotNull, isNull, lt, or } from "drizzle-orm";
import { cookies } from "next/headers";
import { getDb } from "@/db";
import {
  accounts,
  restaurants,
  signedOutSessions,
  staffDevices,
  staffMembers,
} from "@/db/schema";
import { effectiveStatus } from "./plans";
import {
  SESSION_COOKIE_NAME,
  sessionMaxAge,
  signSessionToken,
  verifySessionToken,
  type SessionPayload,
} from "./jwt";

export type SubscriptionStatus =
  | "PENDING_APPROVAL"
  | "ACTIVE"
  | "SUSPENDED"
  | "REJECTED";

export type VerifiedSession =
  | {
      kind: "SUPER_ADMIN";
      account: {
        id: string;
        email: string;
        fullName: string;
      };
    }
  | {
      kind: "RESTAURANT_STAFF";
      account: {
        id: string;
        email: string;
        fullName: string;
      } | null;
      staff: {
        id: string;
        name: string;
        role: "OWNER" | "MANAGER" | "WAITER" | "KITCHEN";
      };
      restaurant: {
        id: string;
        name: string;
        slug: string;
        phone: string;
        address: string;
        accentColor: string;
        logoUrl: string | null;
        subscriptionPlan: "TRIAL" | "BASIC" | "PRO";
        subscriptionStatus: SubscriptionStatus;
        maxTables: number;
        planEndsAt: Date | null;
        /** The plan ran out, which reads as SUSPENDED until it is paid. */
        planOver: boolean;
      };
      supportSession?: {
        impersonatedByAccountId: string;
        impersonatorName: string;
      };
    };

function planState(row: {
  subscriptionStatus: SubscriptionStatus;
  planEndsAt: Date | null;
}) {
  const subscriptionStatus = effectiveStatus(row);
  return {
    subscriptionStatus,
    planEndsAt: row.planEndsAt,
    planOver: subscriptionStatus !== row.subscriptionStatus,
  };
}

export async function hashSecret(value: string): Promise<string> {
  return bcrypt.hash(value, 10);
}

export async function verifySecret(
  value: string,
  hash: string,
): Promise<boolean> {
  return bcrypt.compare(value, hash);
}

/**
 * A short mark of the password or PIN hash. It goes into the session, so a
 * changed password or PIN ends every session that was opened with the old one.
 */
function credentialMark(secretHash: string | null): string {
  return createHmac("sha256", process.env.AUTH_SECRET ?? "")
    .update(secretHash ?? "")
    .digest("base64url")
    .slice(0, 22);
}

/** Ends the session of this browser, also for anyone who copied its cookie. */
export async function endCurrentSession(): Promise<void> {
  const token = (await cookies()).get(SESSION_COOKIE_NAME)?.value;
  const payload = token ? await verifySessionToken(token) : null;
  if (!payload) return;
  const db = getDb();
  await db
    .delete(signedOutSessions)
    .where(lt(signedOutSessions.expiresAt, new Date()));
  await db
    .insert(signedOutSessions)
    .values({ id: payload.id, expiresAt: payload.expiresAt })
    .onConflictDoNothing();
}

/** `secretHash` is the stored hash of the password or PIN that was just used. */
export async function setSessionCookie(
  payload: Omit<SessionPayload, "credential">,
  secretHash: string | null,
): Promise<void> {
  await endCurrentSession();
  const token = await signSessionToken({
    ...payload,
    credential: credentialMark(secretHash),
  });
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: sessionMaxAge(payload.sessionType),
  });
}

export async function clearSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE_NAME);
}

export async function getVerifiedSession(): Promise<VerifiedSession | null> {
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!rawToken) {
    return null;
  }

  const payload = await verifySessionToken(rawToken);
  if (!payload) {
    return null;
  }

  const db = getDb();
  const signedOut = db
    .select({ id: signedOutSessions.id })
    .from(signedOutSessions)
    .where(eq(signedOutSessions.id, payload.id));

  if (payload.sessionType === "ACCOUNT" && payload.accountId) {
    const [[account], ended] = await Promise.all([
      db
        .select({
          id: accounts.id,
          email: accounts.email,
          fullName: accounts.fullName,
          globalRole: accounts.globalRole,
          isActive: accounts.isActive,
          passwordHash: accounts.passwordHash,
        })
        .from(accounts)
        .where(eq(accounts.id, payload.accountId))
        .limit(1),
      signedOut,
    ]);

    if (!account || !account.isActive || ended.length > 0) {
      return null;
    }
    // In Support View the super admin signed in, and is checked below.
    if (
      !payload.impersonatedByAccountId &&
      payload.credential !== credentialMark(account.passwordHash)
    ) {
      return null;
    }

    if (account.globalRole === "SUPER_ADMIN") {
      return {
        kind: "SUPER_ADMIN",
        account: {
          id: account.id,
          email: account.email,
          fullName: account.fullName,
        },
      };
    }

    let supportSession:
      | { impersonatedByAccountId: string; impersonatorName: string }
      | undefined;

    if (payload.impersonatedByAccountId) {
      const [superAdmin] = await db
        .select({
          id: accounts.id,
          fullName: accounts.fullName,
          globalRole: accounts.globalRole,
          isActive: accounts.isActive,
          passwordHash: accounts.passwordHash,
        })
        .from(accounts)
        .where(eq(accounts.id, payload.impersonatedByAccountId))
        .limit(1);

      if (
        !superAdmin ||
        !superAdmin.isActive ||
        superAdmin.globalRole !== "SUPER_ADMIN" ||
        payload.credential !== credentialMark(superAdmin.passwordHash)
      ) {
        return null;
      }

      supportSession = {
        impersonatedByAccountId: superAdmin.id,
        impersonatorName: superAdmin.fullName,
      };
    }

    const membershipQuery = db
      .select({
        staffId: staffMembers.id,
        staffName: staffMembers.name,
        staffRole: staffMembers.role,
        staffActive: staffMembers.isActive,
        restaurantId: restaurants.id,
        restaurantName: restaurants.name,
        restaurantSlug: restaurants.slug,
        restaurantPhone: restaurants.phone,
        restaurantAddress: restaurants.address,
        accentColor: restaurants.accentColor,
        logoUrl: restaurants.logoUrl,
        subscriptionPlan: restaurants.subscriptionPlan,
        subscriptionStatus: restaurants.subscriptionStatus,
        maxTables: restaurants.maxTables,
        planEndsAt: restaurants.planEndsAt,
      })
      .from(staffMembers)
      .innerJoin(restaurants, eq(staffMembers.restaurantId, restaurants.id))
      .where(
        supportSession && payload.restaurantId
          ? and(
              eq(staffMembers.accountId, account.id),
              eq(restaurants.id, payload.restaurantId),
            )
          : eq(staffMembers.accountId, account.id),
      )
      .limit(1);

    const [membership] = await membershipQuery;

    if (!membership || !membership.staffActive) {
      return null;
    }

    return {
      kind: "RESTAURANT_STAFF",
      account: {
        id: account.id,
        email: account.email,
        fullName: account.fullName,
      },
      staff: {
        id: membership.staffId,
        name: membership.staffName,
        role: membership.staffRole,
      },
      restaurant: {
        id: membership.restaurantId,
        name: membership.restaurantName,
        slug: membership.restaurantSlug,
        phone: membership.restaurantPhone,
        address: membership.restaurantAddress,
        accentColor: membership.accentColor,
        logoUrl: membership.logoUrl,
        subscriptionPlan: membership.subscriptionPlan,
        maxTables: membership.maxTables,
        ...planState(membership),
      },
      supportSession,
    };
  }

  if (
    payload.sessionType === "STAFF_PIN" &&
    payload.staffId &&
    payload.deviceId &&
    payload.restaurantId
  ) {
    const pinRow = db
      .select({
        staffId: staffMembers.id,
        staffName: staffMembers.name,
        staffRole: staffMembers.role,
        staffActive: staffMembers.isActive,
        pinHash: staffMembers.pinHash,
        restaurantId: restaurants.id,
        restaurantName: restaurants.name,
        restaurantSlug: restaurants.slug,
        restaurantPhone: restaurants.phone,
        restaurantAddress: restaurants.address,
        accentColor: restaurants.accentColor,
        logoUrl: restaurants.logoUrl,
        subscriptionPlan: restaurants.subscriptionPlan,
        subscriptionStatus: restaurants.subscriptionStatus,
        maxTables: restaurants.maxTables,
        planEndsAt: restaurants.planEndsAt,
      })
      .from(staffMembers)
      .innerJoin(restaurants, eq(staffMembers.restaurantId, restaurants.id))
      // Taking a phone off the list ends its session at once.
      .innerJoin(
        staffDevices,
        and(
          eq(staffDevices.id, payload.deviceId),
          eq(staffDevices.restaurantId, restaurants.id),
          isNotNull(staffDevices.linkedAt),
          or(
            isNull(staffDevices.staffId),
            eq(staffDevices.staffId, staffMembers.id),
          ),
        ),
      )
      .where(
        and(
          eq(staffMembers.id, payload.staffId),
          eq(staffMembers.restaurantId, payload.restaurantId),
        ),
      )
      .limit(1);
    const [[membership], ended] = await Promise.all([pinRow, signedOut]);

    if (
      !membership ||
      !membership.staffActive ||
      ended.length > 0 ||
      payload.credential !== credentialMark(membership.pinHash)
    ) {
      return null;
    }

    return {
      kind: "RESTAURANT_STAFF",
      account: null,
      staff: {
        id: membership.staffId,
        name: membership.staffName,
        role: membership.staffRole,
      },
      restaurant: {
        id: membership.restaurantId,
        name: membership.restaurantName,
        slug: membership.restaurantSlug,
        phone: membership.restaurantPhone,
        address: membership.restaurantAddress,
        accentColor: membership.accentColor,
        logoUrl: membership.logoUrl,
        subscriptionPlan: membership.subscriptionPlan,
        maxTables: membership.maxTables,
        ...planState(membership),
      },
    };
  }

  return null;
}

export function resolveRedirectPath(session: VerifiedSession): string {
  if (session.kind === "SUPER_ADMIN") {
    return "/super-admin";
  }

  const { subscriptionStatus } = session.restaurant;
  if (
    subscriptionStatus === "PENDING_APPROVAL" ||
    subscriptionStatus === "REJECTED"
  ) {
    return "/pending-approval";
  }
  if (subscriptionStatus === "SUSPENDED") {
    return "/suspended";
  }

  if (session.staff.role === "KITCHEN") {
    return "/kitchen";
  }
  if (session.staff.role === "WAITER") {
    return "/staff";
  }
  return "/admin";
}
