import bcrypt from "bcryptjs";
import { and, eq } from "drizzle-orm";
import { cookies } from "next/headers";
import { getDb } from "@/db";
import { accounts, restaurants, staffMembers } from "@/db/schema";
import {
  SESSION_COOKIE_NAME,
  SESSION_MAX_AGE_SECONDS,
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
      };
      supportSession?: {
        impersonatedByAccountId: string;
        impersonatorName: string;
      };
    };

export async function hashSecret(value: string): Promise<string> {
  return bcrypt.hash(value, 10);
}

export async function verifySecret(
  value: string,
  hash: string,
): Promise<boolean> {
  return bcrypt.compare(value, hash);
}

export async function setSessionCookie(payload: SessionPayload): Promise<void> {
  const token = await signSessionToken(payload);
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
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

  if (payload.sessionType === "ACCOUNT" && payload.accountId) {
    const [account] = await db
      .select({
        id: accounts.id,
        email: accounts.email,
        fullName: accounts.fullName,
        globalRole: accounts.globalRole,
        isActive: accounts.isActive,
      })
      .from(accounts)
      .where(eq(accounts.id, payload.accountId))
      .limit(1);

    if (!account || !account.isActive) {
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
        })
        .from(accounts)
        .where(eq(accounts.id, payload.impersonatedByAccountId))
        .limit(1);

      if (
        !superAdmin ||
        !superAdmin.isActive ||
        superAdmin.globalRole !== "SUPER_ADMIN"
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
        subscriptionStatus: membership.subscriptionStatus,
        maxTables: membership.maxTables,
      },
      supportSession,
    };
  }

  if (
    payload.sessionType === "STAFF_PIN" &&
    payload.staffId &&
    payload.restaurantId
  ) {
    const [membership] = await db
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
      })
      .from(staffMembers)
      .innerJoin(restaurants, eq(staffMembers.restaurantId, restaurants.id))
      .where(
        and(
          eq(staffMembers.id, payload.staffId),
          eq(staffMembers.restaurantId, payload.restaurantId),
        ),
      )
      .limit(1);

    if (!membership || !membership.staffActive) {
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
        subscriptionStatus: membership.subscriptionStatus,
        maxTables: membership.maxTables,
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
