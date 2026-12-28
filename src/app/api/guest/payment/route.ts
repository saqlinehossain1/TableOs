import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { payments, tableSessions, waiterCalls } from "@/db/schema";
import { formatTaka } from "@/lib/money";
import { checkRateLimit } from "@/lib/rate-limit";
import { readJson } from "@/lib/read-json";
import {
  lockTableSession,
  readSessionBill,
  SESSION_ENDED,
  verifyActiveGuestSession,
} from "@/lib/table-session";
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
    body = await readJson(request);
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
    const session = await lockTableSession(tx, verified.session.id, restaurantId);
    if (!session || session.status === "CLOSED") {
      return {
        error: SESSION_ENDED,
        status: 409 as const,
        sessionClosed: true,
      };
    }

    const bill = await readSessionBill(tx, session.id);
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

    if (bill.availableToRequest <= 0) {
      return {
        error:
          "All remaining balance has already been requested for waiter confirmation.",
        status: 409 as const,
      };
    }

    // The last part of a bill can be smaller than one taka.
    const smallest = Math.min(1, bill.availableToRequest);
    const chargeAmount = data.amountOverride
      ? Math.round(data.amountOverride * 100) / 100
      : bill.availableToRequest;

    if (chargeAmount < smallest || chargeAmount > bill.availableToRequest) {
      return {
        error: `Split payment amount must be between ${formatTaka(smallest)} and ${formatTaka(bill.availableToRequest)}.`,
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
      .where(eq(tableSessions.id, session.id));

    const refSuffix = combinedRef ? ` · ${combinedRef}` : "";
    await tx.insert(waiterCalls).values({
      restaurantId,
      tableId: verified.table.id,
      tableSessionId: verified.session.id,
      callType: "BILL",
      status: "OPEN",
      note: `${METHOD_LABELS[data.method] || data.method} · ${formatTaka(chargeAmount)}${refSuffix}`,
    });

    return { payment: createdPayment, bill };
  });

  if ("error" in result) {
    const { status, ...body } = result;
    return NextResponse.json(body, { status });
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
