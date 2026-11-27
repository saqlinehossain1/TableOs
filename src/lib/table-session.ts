import { and, eq, inArray, ne } from "drizzle-orm";
import { getDb } from "@/db";
import {
  orders,
  restaurants,
  restaurantTables,
  tableSessions,
  waiterCalls,
} from "@/db/schema";
import { generateSessionToken } from "./tokens";

export async function resolveOrCreateTableSession(
  slug: string,
  qrToken: string,
) {
  const db = getDb();

  const [restaurant] = await db
    .select()
    .from(restaurants)
    .where(eq(restaurants.slug, slug))
    .limit(1);

  if (!restaurant || restaurant.subscriptionStatus !== "ACTIVE") {
    return { status: "RESTAURANT_UNAVAILABLE" as const };
  }

  const [table] = await db
    .select()
    .from(restaurantTables)
    .where(
      and(
        eq(restaurantTables.restaurantId, restaurant.id),
        eq(restaurantTables.qrToken, qrToken),
        eq(restaurantTables.isActive, true),
      ),
    )
    .limit(1);

  if (!table) {
    return { status: "INVALID_QR" as const };
  }

  const [existingSession] = await db
    .select()
    .from(tableSessions)
    .where(
      and(
        eq(tableSessions.tableId, table.id),
        ne(tableSessions.status, "CLOSED"),
      ),
    )
    .limit(1);

  if (existingSession) {
    return {
      status: "OK" as const,
      restaurant,
      table,
      session: existingSession,
      resumed: true,
    };
  }

  try {
    const [createdSession] = await db
      .insert(tableSessions)
      .values({
        restaurantId: restaurant.id,
        tableId: table.id,
        sessionToken: generateSessionToken(),
        status: "OPEN_UNVERIFIED",
      })
      .returning();

    return {
      status: "OK" as const,
      restaurant,
      table,
      session: createdSession,
      resumed: false,
    };
  } catch {
    // Handle concurrent first scan at the same table using the partial unique index.
    const [concurrentSession] = await db
      .select()
      .from(tableSessions)
      .where(
        and(
          eq(tableSessions.tableId, table.id),
          ne(tableSessions.status, "CLOSED"),
        ),
      )
      .limit(1);

    if (!concurrentSession) {
      throw new Error("Could not initialize table session.");
    }

    return {
      status: "OK" as const,
      restaurant,
      table,
      session: concurrentSession,
      resumed: true,
    };
  }
}

export async function verifyActiveGuestSession(
  slug: string,
  qrToken: string,
  sessionToken: string,
) {
  const db = getDb();

  const [restaurant] = await db
    .select()
    .from(restaurants)
    .where(eq(restaurants.slug, slug))
    .limit(1);

  if (!restaurant || restaurant.subscriptionStatus !== "ACTIVE") {
    return { error: "Restaurant is unavailable.", status: 403 as const };
  }

  const [table] = await db
    .select()
    .from(restaurantTables)
    .where(
      and(
        eq(restaurantTables.restaurantId, restaurant.id),
        eq(restaurantTables.qrToken, qrToken),
        eq(restaurantTables.isActive, true),
      ),
    )
    .limit(1);

  if (!table) {
    return { error: "This table QR code is no longer active.", status: 404 as const };
  }

  const [session] = await db
    .select()
    .from(tableSessions)
    .where(
      and(
        eq(tableSessions.sessionToken, sessionToken),
        eq(tableSessions.tableId, table.id),
        eq(tableSessions.restaurantId, restaurant.id),
      ),
    )
    .limit(1);

  if (!session) {
    return { error: "Session not found. Please scan the table QR again.", status: 404 as const };
  }

  if (session.status === "CLOSED") {
    return {
      error: "This dining session has ended. Scan the table QR to start a new session.",
      status: 409 as const,
      sessionClosed: true,
    };
  }

  return { restaurant, table, session };
}

type DbTransaction = Parameters<Parameters<ReturnType<typeof getDb>["transaction"]>[0]>[0];

/**
 * Closes a table dining session and reconciles any leftover open state so
 * closed sessions never leave dead waiter calls or zombie KDS tickets behind.
 */
export async function closeTableSessionInTx(
  tx: DbTransaction,
  params: {
    sessionId: string;
    restaurantId: string;
    staffId: string;
    now?: Date;
  },
) {
  const now = params.now ?? new Date();

  const [closedSession] = await tx
    .update(tableSessions)
    .set({
      status: "CLOSED",
      closedAt: now,
    })
    .where(
      and(
        eq(tableSessions.id, params.sessionId),
        eq(tableSessions.restaurantId, params.restaurantId),
      ),
    )
    .returning();

  await tx
    .update(waiterCalls)
    .set({
      status: "RESOLVED",
      resolvedByStaffId: params.staffId,
      resolvedAt: now,
    })
    .where(
      and(
        eq(waiterCalls.tableSessionId, params.sessionId),
        eq(waiterCalls.restaurantId, params.restaurantId),
        ne(waiterCalls.status, "RESOLVED"),
      ),
    );

  // Ready dishes at table close were prepared and handed off -> mark SERVED.
  await tx
    .update(orders)
    .set({ status: "SERVED" })
    .where(
      and(
        eq(orders.tableSessionId, params.sessionId),
        eq(orders.restaurantId, params.restaurantId),
        eq(orders.status, "READY"),
      ),
    );

  // Unfinished or unconfirmed orders at close -> cancel so KDS stays clean.
  await tx
    .update(orders)
    .set({ status: "CANCELLED" })
    .where(
      and(
        eq(orders.tableSessionId, params.sessionId),
        eq(orders.restaurantId, params.restaurantId),
        inArray(orders.status, [
          "PENDING_CONFIRMATION",
          "CONFIRMED",
          "PREPARING",
        ]),
      ),
    );

  return closedSession;
}
