import { and, eq, getTableColumns, inArray, ne } from "drizzle-orm";
import { getDb } from "@/db";
import {
  orders,
  payments,
  restaurants,
  restaurantTables,
  tableSessions,
  unpaidClosings,
  waiterCalls,
} from "@/db/schema";
import { calculateSessionBill } from "./guest-experience";
import { logoPhotoUrl } from "./photos";
import { effectiveStatus } from "./plans";
import { generateSessionToken } from "./tokens";
import type { UnpaidReason } from "./unpaid";
import { hasNul, isUuid } from "./utils";

/** Less than one taka left on a bill is loose change and not a debt. */
const SMALLEST_DEBT = 1;

/** Guest pages ask often, so the logo travels as an address and not as a file. */
const guestRestaurant = {
  ...getTableColumns(restaurants),
  logoUrl: logoPhotoUrl,
};

export const SESSION_ENDED =
  "This dining session has ended. Scan the table QR to start a new session.";

/**
 * The printed QR code opens the plain table address. Once the menu is open, the
 * page adds its own session id to that address, so a refresh arrives with
 * `visitId` and a new scan arrives without it. Only a scan may start a session.
 */
export async function resolveOrCreateTableSession(
  slug: string,
  qrToken: string,
  visitId?: string,
) {
  if (hasNul(slug, qrToken)) {
    return { status: "RESTAURANT_UNAVAILABLE" as const };
  }
  const db = getDb();

  const [restaurant] = await db
    .select(guestRestaurant)
    .from(restaurants)
    .where(eq(restaurants.slug, slug))
    .limit(1);

  if (!restaurant || effectiveStatus(restaurant) !== "ACTIVE") {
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

  if (visitId && isUuid(visitId)) {
    const [visit] = await db
      .select()
      .from(tableSessions)
      .where(
        and(
          eq(tableSessions.id, visitId),
          eq(tableSessions.tableId, table.id),
        ),
      )
      .limit(1);

    if (visit) {
      return {
        status: "OK" as const,
        restaurant,
        table,
        session: visit,
        resumed: true,
      };
    }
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
    .select(guestRestaurant)
    .from(restaurants)
    .where(eq(restaurants.slug, slug))
    .limit(1);

  if (!restaurant || effectiveStatus(restaurant) !== "ACTIVE") {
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
      error: SESSION_ENDED,
      status: 409 as const,
      sessionClosed: true,
    };
  }

  return { restaurant, table, session };
}

export type DbTransaction = Parameters<Parameters<ReturnType<typeof getDb>["transaction"]>[0]>[0];

/**
 * Holds one table visit until the transaction ends. Everything that changes its
 * orders or money takes this first, so two people cannot act on the same bill
 * at once. Without it both would read the bill before either had changed it.
 */
export async function lockTableSession(
  tx: DbTransaction,
  sessionId: string,
  restaurantId: string,
) {
  const [session] = await tx
    .select()
    .from(tableSessions)
    .where(
      and(
        eq(tableSessions.id, sessionId),
        eq(tableSessions.restaurantId, restaurantId),
      ),
    )
    .for("no key update");
  return session;
}

/** Reads the bill as it is now. Take the lock above first. */
export async function readSessionBill(tx: DbTransaction, sessionId: string) {
  const sessionOrders = await tx
    .select()
    .from(orders)
    .where(eq(orders.tableSessionId, sessionId));
  const sessionPayments = await tx
    .select()
    .from(payments)
    .where(eq(payments.tableSessionId, sessionId));
  return calculateSessionBill(sessionOrders, sessionPayments);
}

/** The guest asked to pay or has paid, so nobody has to bring the bill any more. */
export async function resolveBillCalls(
  tx: DbTransaction,
  params: { sessionId: string; staffId: string | null; now: Date },
) {
  await tx
    .update(waiterCalls)
    .set({
      status: "RESOLVED",
      resolvedByStaffId: params.staffId,
      resolvedAt: params.now,
    })
    .where(
      and(
        eq(waiterCalls.tableSessionId, params.sessionId),
        eq(waiterCalls.callType, "BILL"),
        ne(waiterCalls.status, "RESOLVED"),
      ),
    );
}

/** Thrown to undo everything when the money of a table is not settled yet. */
export class OpenBillError extends Error {
  constructor(
    message: string,
    readonly amounts: { unpaid: number } | { refundDue: number },
  ) {
    super(message);
  }
}

/**
 * Closes a table dining session and reconciles any leftover open state so
 * closed sessions never leave dead waiter calls or zombie KDS tickets behind.
 * What the guest still owed is kept for the owner, with who closed it and why.
 * The caller holds the session lock.
 */
export async function closeTableSessionInTx(
  tx: DbTransaction,
  params: {
    sessionId: string;
    restaurantId: string;
    staffId: string;
    unpaidReason?: UnpaidReason;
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

  // A payment nobody confirmed can no longer be confirmed once the table closes.
  await tx
    .update(payments)
    .set({ status: "CANCELLED", confirmedByStaffId: params.staffId })
    .where(
      and(
        eq(payments.tableSessionId, params.sessionId),
        eq(payments.status, "REQUESTED"),
      ),
    );

  const { remainingDue, refundDue } = await readSessionBill(tx, params.sessionId);
  // Closing cancels unfinished food. If it was paid for, the guest would lose
  // both the food and the money.
  if (refundDue > 0) {
    throw new OpenBillError(
      "The guest paid for more than was served. Finish the food or give the money back first.",
      { refundDue },
    );
  }
  if (remainingDue >= SMALLEST_DEBT) {
    if (!params.unpaidReason) {
      throw new OpenBillError(
        "Part of the bill is not paid. Choose a reason to close the table.",
        { unpaid: remainingDue },
      );
    }
    await tx.insert(unpaidClosings).values({
      restaurantId: params.restaurantId,
      tableId: closedSession.tableId,
      tableSessionId: closedSession.id,
      staffId: params.staffId,
      amount: remainingDue.toFixed(2),
      reason: params.unpaidReason,
      createdAt: now,
    });
  }

  return closedSession;
}
