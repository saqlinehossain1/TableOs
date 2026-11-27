import { and, desc, eq, ne } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { orders, payments, tableSessions, waiterCalls } from "@/db/schema";
import { calculateSessionBill } from "@/lib/guest-experience";
import { checkRateLimit } from "@/lib/rate-limit";
import { verifyActiveGuestSession } from "@/lib/table-session";
import { getClientIp } from "@/lib/utils";
import { guestPaymentRequestSchema } from "@/lib/validation";

const METHOD_LABELS: Record<string, string> = {
  PHYSICAL_CASH: "Pay Cash at Table",
  PHYSICAL_CARD: "Pay Card (POS) at Table",
  ONLINE_MFS: "Online MFS (bKash / Nagad)",
  ONLINE_CARD: "Online Card / SSLCommerz",
};

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const parsed = guestPaymentRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid payment payload" },
      { status: 400 },
    );
  }

  const data = parsed.data;
  const verified = await verifyActiveGuestSession(
    data.slug,
    data.qrToken,
    data.sessionToken,
  );
  if ("error" in verified) {
    return NextResponse.json(
      {
        error: verified.error,
        sessionClosed: "sessionClosed" in verified ? verified.sessionClosed : false,
      },
      { status: verified.status },
    );
  }

  const ip = getClientIp(request.headers);
  const rate = checkRateLimit(
    `guest-pay:${verified.session.id}:${ip}`,
    8,
    2 * 60 * 1000,
  );
  if (!rate.allowed) {
    return NextResponse.json(
      {
        error: `Please wait ${rate.retryAfterSeconds}s before submitting another payment request.`,
      },
      { status: 429 },
    );
  }

  const db = getDb();
  const restaurantId = verified.restaurant.id;

  const result = await db.transaction(async (tx) => {
    const [sessionOrders, sessionPayments] = await Promise.all([
      tx
        .select()
        .from(orders)
        .where(
          and(
            eq(orders.tableSessionId, verified.session.id),
            eq(orders.restaurantId, restaurantId),
          ),
        ),
      tx
        .select()
        .from(payments)
        .where(
          and(
            eq(payments.tableSessionId, verified.session.id),
            eq(payments.restaurantId, restaurantId),
          ),
        )
        .orderBy(desc(payments.createdAt)),
    ]);

    const bill = calculateSessionBill(sessionOrders, sessionPayments);
    if (bill.activeOrderCount === 0 || bill.totalAmount <= 0) {
      return {
        error: "Place an order before requesting a bill or payment.",
        status: 400 as const,
      };
    }

    if (bill.isFullyPaid || bill.remainingDue <= 0) {
      return {
        error: "Your table bill has already been paid in full.",
        status: 409 as const,
      };
    }

    if (bill.availableToRequest <= 0.01) {
      return {
        error:
          "All remaining balance has already been requested for waiter confirmation.",
        status: 409 as const,
      };
    }

    const chargeAmount = data.amountOverride
      ? Math.round(data.amountOverride * 100) / 100
      : bill.availableToRequest;

    if (chargeAmount < 1 || chargeAmount > bill.availableToRequest + 0.01) {
      return {
        error: `Split payment amount must be between ৳1 and ৳${bill.availableToRequest.toFixed(0)}.`,
        status: 400 as const,
      };
    }

    if (
      (data.method === "ONLINE_MFS" || data.method === "ONLINE_CARD") &&
      data.gatewayRef.trim().length < 4
    ) {
      return {
        error:
          "Please enter a valid MFS / transaction reference code (min 4 chars).",
        status: 400 as const,
      };
    }

    const combinedRef = [data.payerLabel.trim(), data.gatewayRef.trim()]
      .filter(Boolean)
      .join(" · ");

    const [createdPayment] = await tx
      .insert(payments)
      .values({
        restaurantId,
        tableId: verified.table.id,
        tableSessionId: verified.session.id,
        method: data.method,
        status: "REQUESTED",
        amount: chargeAmount.toFixed(2),
        gatewayRef: combinedRef || null,
      })
      .returning();

    await tx
      .update(tableSessions)
      .set({ status: "PAYMENT_REQUESTED" })
      .where(
        and(
          eq(tableSessions.id, verified.session.id),
          ne(tableSessions.status, "CLOSED"),
        ),
      );

    const refSuffix = combinedRef ? ` · ${combinedRef}` : "";
    await tx.insert(waiterCalls).values({
      restaurantId,
      tableId: verified.table.id,
      tableSessionId: verified.session.id,
      callType: "BILL",
      status: "OPEN",
      note: `${METHOD_LABELS[data.method] || data.method} · ৳${chargeAmount.toFixed(0)}${refSuffix}`,
    });

    return { payment: createdPayment, bill };
  });

  if ("error" in result) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }

  return NextResponse.json(
    {
      payment: result.payment,
      bill: result.bill,
      sessionStatus: "PAYMENT_REQUESTED",
    },
    { status: 201 },
  );
}
