import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { waiterCalls } from "@/db/schema";
import { checkRateLimit } from "@/lib/rate-limit";
import { readJson } from "@/lib/read-json";
import { verifyActiveGuestSession } from "@/lib/table-session";
import { getClientIp } from "@/lib/utils";
import { guestWaiterCallSchema } from "@/lib/validation";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await readJson(request);
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const parsed = guestWaiterCallSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid waiter call request" },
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
  const sessionRate = checkRateLimit(
    `waiter-call:session:${verified.session.id}`,
    1,
    45 * 1000,
  );
  if (!sessionRate.allowed) {
    return NextResponse.json(
      {
        error: `Waiter already notified. Please wait ${sessionRate.retryAfterSeconds}s before calling again.`,
        retryAfterSeconds: sessionRate.retryAfterSeconds,
      },
      { status: 429 },
    );
  }

  const ipRate = checkRateLimit(
    `waiter-call:ip:${ip}:${verified.restaurant.id}`,
    10,
    10 * 60 * 1000,
  );
  if (!ipRate.allowed) {
    return NextResponse.json(
      {
        error: `Too many requests. Please wait ${ipRate.retryAfterSeconds}s.`,
        retryAfterSeconds: ipRate.retryAfterSeconds,
      },
      { status: 429 },
    );
  }

  const db = getDb();
  const [call] = await db
    .insert(waiterCalls)
    .values({
      restaurantId: verified.restaurant.id,
      tableId: verified.table.id,
      tableSessionId: verified.session.id,
      callType: data.callType,
      status: "OPEN",
      note: data.note || null,
    })
    .returning();

  return NextResponse.json(
    {
      call: {
        id: call.id,
        callType: call.callType,
        status: call.status,
        createdAt: call.createdAt,
      },
      cooldownSeconds: 45,
    },
    { status: 201 },
  );
}
