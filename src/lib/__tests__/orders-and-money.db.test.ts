import { createHash, randomUUID } from "crypto";
import bcrypt from "bcryptjs";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { isPaidAndOpen } from "@/components/waiter-tables";
import { resetRateLimitForTest } from "@/lib/rate-limit";
import {
  connect,
  cookieMock,
  jar,
  jsonRequest,
  makeRestaurant,
  params,
  TEST_URL,
} from "./test-db";

vi.mock("next/headers", () => cookieMock);

type Visit = Awaited<ReturnType<typeof makeRestaurant>>["visits"][number];

describe.skipIf(!TEST_URL)("orders and money with several people at once", () => {
  let sql: ReturnType<typeof connect>;
  let place: Awaited<ReturnType<typeof makeRestaurant>>;
  let next = 0;
  const visit = () => place.visits[next++];

  beforeAll(async () => {
    sql = connect();
    place = await makeRestaurant(sql, 60);
  });
  beforeEach(() => resetRateLimitForTest());
  afterAll(async () => {
    await sql.end();
  });

  const order = async (v: Visit, quantity = 1) =>
    (await import("@/app/api/guest/orders/route")).POST(
      jsonRequest({ ...v.guest, items: [{ menuItemId: place.itemId, quantity }] }),
    );
  const askToPay = async (v: Visit, amountOverride?: number) =>
    (await import("@/app/api/guest/payment/route")).POST(
      jsonRequest({ ...v.guest, method: "PHYSICAL_CASH", amountOverride }),
    );
  const setPayment = async (id: string, body: object) =>
    (await import("@/app/api/staff/payments/[id]/route")).PATCH(jsonRequest(body), params(id));
  const setOrder = async (id: string, status: string) =>
    (await import("@/app/api/staff/orders/[id]/route")).PATCH(jsonRequest({ status }), params(id));
  const close = async (v: Visit, body: object = {}) =>
    (await import("@/app/api/staff/sessions/[id]/close/route")).POST(
      jsonRequest(body),
      params(v.sessionId),
    );
  const takePayment = async (v: Visit, method = "PHYSICAL_CASH") =>
    (await import("@/app/api/staff/sessions/[id]/payment/route")).POST(
      jsonRequest({ method }),
      params(v.sessionId),
    );
  const statuses = async (work: Promise<Response>[]) =>
    (await Promise.all(work)).map((res) => res.status).sort();

  it("asks for the bill once when two guests press Pay together", async () => {
    for (let round = 0; round < 5; round++) {
      const v = visit();
      expect((await order(v)).status).toBe(201);
      expect(await statuses([askToPay(v), askToPay(v)])).toEqual([201, 409]);
      const [{ total }] = await sql`
        select sum(amount)::float total from payments where table_session_id = ${v.sessionId}`;
      expect(total).toBe(300);
    }
  });

  it("tells the waiter about a payment once, then shows the table as paid", async () => {
    const v = visit();
    const { order: placed } = await (await order(v)).json();
    const look = async () => {
      const { getWaiterBoardData } = await import("@/lib/staff-board-data");
      const board = await getWaiterBoardData(place.id);
      const table = board.tables.find((one) => one.activeSession?.id === v.sessionId)!;
      return {
        calls: board.waiterCalls.filter((one) => one.tableSessionId === v.sessionId),
        payments: board.pendingPayments.filter((one) => one.tableSessionId === v.sessionId),
        table,
      };
    };

    const { POST: callWaiter } = await import("@/app/api/guest/waiter-call/route");
    expect((await callWaiter(jsonRequest({ ...v.guest, callType: "BILL" }))).status).toBe(201);
    expect((await look()).calls).toHaveLength(1);

    const { payment } = await (await askToPay(v)).json();
    const asked = await look();
    expect(asked.calls).toHaveLength(0);
    expect(asked.payments).toHaveLength(1);
    expect(isPaidAndOpen(asked.table, 1)).toBe(false);

    await setPayment(payment.id, { status: "PAID" });
    // Paid, but the food is not on the table yet.
    expect(isPaidAndOpen((await look()).table, 0)).toBe(false);
    await sql`update orders set status = 'SERVED' where id = ${placed.id}`;
    const paid = await look();
    expect(isPaidAndOpen(paid.table, 0)).toBe(true);
    expect(paid.table.latestPayment?.paidAt).toBeTruthy();
  });

  it("lets only one of paid and cancelled win", async () => {
    for (let round = 0; round < 5; round++) {
      const v = visit();
      await order(v);
      const { payment } = await (await askToPay(v)).json();
      expect(
        await statuses([
          setPayment(payment.id, { status: "PAID" }),
          setPayment(payment.id, { status: "CANCELLED" }),
        ]),
      ).toEqual([200, 409]);
    }
  });

  it("never brings a cancelled order back, or confirms it twice", async () => {
    for (let round = 0; round < 5; round++) {
      const v = visit();
      const { order: placed } = await (await order(v)).json();
      expect(
        await statuses([setOrder(placed.id, "CONFIRMED"), setOrder(placed.id, "CONFIRMED")]),
      ).toEqual([200, 409]);

      const w = visit();
      const { order: other } = await (await order(w)).json();
      const [confirm, cancel] = await Promise.all([
        setOrder(other.id, "CONFIRMED"),
        setOrder(other.id, "CANCELLED"),
      ]);
      const [row] = await sql`select status from orders where id = ${other.id}`;
      // Confirming first and cancelling after is allowed; the reverse is not.
      expect(cancel.status).toBe(200);
      expect(row.status).toBe("CANCELLED");
      expect([200, 409]).toContain(confirm.status);
    }
  });

  it("gives every order its own number", async () => {
    const orders = await Promise.all(Array.from({ length: 10 }, () => order(visit())));
    const numbers = await Promise.all(
      orders.map(async (res) => (await res.json()).order.orderNumber),
    );
    expect(new Set(numbers).size).toBe(10);
  });

  it("never leaves an order waiting on a closed table", async () => {
    for (let round = 0; round < 6; round++) {
      const v = visit();
      const [placed, closed] = await Promise.all([order(v), close(v)]);
      expect([201, 409]).toContain(placed.status);
      expect(closed.status).toBe(200);
      const [{ stuck }] = await sql`
        select count(*)::int stuck from orders
        where table_session_id = ${v.sessionId} and status = 'PENDING_CONFIRMATION'`;
      expect(stuck).toBe(0);
    }
  });

  const served = async (v: Visit) => {
    const { order: placed } = await (await order(v)).json();
    await sql`update orders set status = 'SERVED' where id = ${placed.id}`;
  };
  const unpaid = (v: Visit) => sql`
    select amount::float, reason, staff_id from unpaid_closings
    where table_session_id = ${v.sessionId}`;

  it("asks why before a table with an unpaid bill is closed, and keeps it", async () => {
    const v = visit();
    await served(v);
    const refused = await close(v);
    expect(refused.status).toBe(409);
    expect((await refused.json()).unpaid).toBe(300);
    expect(await unpaid(v)).toHaveLength(0);

    expect((await close(v, { unpaidReason: "GUEST_LEFT" })).status).toBe(200);
    expect(await unpaid(v)).toEqual([
      { amount: 300, reason: "GUEST_LEFT", staff_id: place.ownerStaffId },
    ]);

    const { getRestaurantSalesReport } = await import("@/lib/sales-analytics");
    const report = await getRestaurantSalesReport(place.id, "all");
    expect(report.unpaid.total).toBe(300);
    expect(report.unpaid.closings[0]).toMatchObject({ reason: "GUEST_LEFT", staffName: "Owner" });
  });

  it("does the same when only a part is paid", async () => {
    const v = visit();
    await served(v);
    const { payment } = await (await askToPay(v, 100)).json();
    await askToPay(v, 50);
    const paid = { status: "PAID", closeSession: true };
    expect((await setPayment(payment.id, paid)).status).toBe(409);
    const [row] = await sql`select status from payments where id = ${payment.id}`;
    expect(row.status).toBe("REQUESTED");
    expect((await setPayment(payment.id, { ...paid, unpaidReason: "FREE" })).status).toBe(200);
    expect(await unpaid(v)).toMatchObject([{ amount: 200, reason: "FREE" }]);
    const [{ open }] = await sql`
      select count(*)::int open from payments
      where table_session_id = ${v.sessionId} and status = 'REQUESTED'`;
    expect(open).toBe(0);
  });

  it("records money a waiter takes directly, once", async () => {
    const v = visit();
    await served(v);
    expect(await statuses([takePayment(v), takePayment(v)])).toEqual([201, 409]);
    const rows = await sql`
      select amount::float, status, method, confirmed_by_staff_id staff
      from payments where table_session_id = ${v.sessionId}`;
    expect(rows).toEqual([
      { amount: 300, status: "PAID", method: "PHYSICAL_CASH", staff: place.ownerStaffId },
    ]);
    expect((await close(v)).status).toBe(200);
    expect(await unpaid(v)).toHaveLength(0);
  });

  const giveBack = async (v: Visit, method = "PHYSICAL_CASH") =>
    (await import("@/app/api/staff/sessions/[id]/refund/route")).POST(
      jsonRequest({ method }),
      params(v.sessionId),
    );
  const sum = async (v: Visit) =>
    (
      await sql`select coalesce(sum(amount), 0)::float total from payments
        where table_session_id = ${v.sessionId} and status = 'PAID'`
    )[0].total;

  it("does not cancel food that is already paid for", async () => {
    const v = visit();
    const { order: placed } = await (await order(v)).json();
    await setOrder(placed.id, "CONFIRMED");
    expect((await takePayment(v)).status).toBe(201);
    expect((await close(v)).status).toBe(409);
    expect((await close(v, { unpaidReason: "OTHER" })).status).toBe(409);
    const [row] = await sql`select status from orders where id = ${placed.id}`;
    expect(row.status).toBe("CONFIRMED");
    await setOrder(placed.id, "PREPARING");
    await setOrder(placed.id, "READY");
    expect((await close(v)).status).toBe(200);
  });

  it("keeps asking for a refund until it is given, once", async () => {
    const v = visit();
    const { order: placed } = await (await order(v)).json();
    await setOrder(placed.id, "CONFIRMED");
    expect((await giveBack(v)).status).toBe(409);
    await takePayment(v);
    await setOrder(placed.id, "CANCELLED");

    const { getWaiterBoardData } = await import("@/lib/staff-board-data");
    const onBoard = async () =>
      (await getWaiterBoardData(place.id)).tables.find((t) => t.id === v.tableId);
    expect((await onBoard())?.refundDue).toBe(300);
    expect((await close(v)).status).toBe(409);

    const { getRestaurantSalesReport } = await import("@/lib/sales-analytics");
    const before = await getRestaurantSalesReport(place.id, "all");
    expect(await statuses([giveBack(v), giveBack(v)])).toEqual([201, 409]);
    expect(await sum(v)).toBe(0);
    expect((await onBoard())?.refundDue).toBe(0);
    const after = await getRestaurantSalesReport(place.id, "all");
    expect(before.totalSales - after.totalSales).toBe(300);
    // Money given back is not another paid bill.
    expect(after.paidTransactionsCount).toBe(before.paidTransactionsCount);
    expect((await close(v)).status).toBe(200);
  });

  it("lets a guest pay the last half taka", async () => {
    const v = visit();
    await served(v);
    expect((await askToPay(v, 0.5)).status).toBe(400);
    expect((await askToPay(v, 299.5)).status).toBe(201);
    expect((await askToPay(v)).status).toBe(201);
    const [{ total }] = await sql`
      select sum(amount)::float total from payments where table_session_id = ${v.sessionId}`;
    expect(total).toBe(300);
  });

  it("takes the same order once when the phone sends it again", async () => {
    const v = visit();
    const { POST } = await import("@/app/api/guest/orders/route");
    const send = (requestId: string) =>
      POST(
        jsonRequest({
          ...v.guest,
          requestId,
          items: [{ menuItemId: place.itemId, quantity: 2 }],
        }),
      );
    const id = randomUUID();
    const both = await Promise.all([send(id), send(id)]);
    expect(both.map((res) => res.status).sort()).toEqual([200, 201]);
    const [first, second] = await Promise.all(both.map((res) => res.json()));
    expect(first.order.id).toBe(second.order.id);
    expect(second.order.items).toHaveLength(1);
    expect((await send(randomUUID())).status).toBe(201);
    const [{ n }] = await sql`
      select count(*)::int n from orders where table_session_id = ${v.sessionId}`;
    expect(n).toBe(2);
  });

  it("locks a shared tablet after wrong PINs only", async () => {
    const token = `tablet-${randomUUID()}`;
    await sql`insert into staff_members (restaurant_id, name, role, pin_hash)
      values (${place.id}, 'Karim', 'WAITER', ${bcrypt.hashSync("4821", 4)})`;
    await sql`insert into staff_devices (restaurant_id, token_hash, linked_at)
      values (${place.id}, ${createHash("sha256").update(token).digest("hex")}, now())`;
    const before = new Map(jar);
    jar.set("tableos_device", token);
    const { POST } = await import("@/app/api/auth/staff-login/route");
    const signIn = async (pin: string) => (await POST(jsonRequest({ pin }))).status;

    for (let i = 0; i < 8; i++) expect(await signIn("4821")).toBe(200);
    for (let i = 0; i < 4; i++) expect(await signIn("0000")).toBe(401);
    // A right PIN in between does not give more guesses.
    expect(await signIn("4821")).toBe(200);
    expect(await signIn("0000")).toBe(401);
    expect(await signIn("4821")).toBe(429);
    jar.clear();
    before.forEach((value, name) => jar.set(name, value));
  });

  it("keeps photos out of the menu page and serves them on their own", async () => {
    const photo = `data:image/webp;base64,${Buffer.from("not a real photo").toString("base64")}`;
    await sql`update menu_items set image_url = ${photo} where id = ${place.itemId}`;
    const { menuPhotoUrl } = await import("@/lib/photos");
    const { getDb } = await import("@/db");
    const { menuItems } = await import("@/db/schema");
    const { eq } = await import("drizzle-orm");
    const [row] = await getDb()
      .select({ url: menuPhotoUrl })
      .from(menuItems)
      .where(eq(menuItems.id, place.itemId));
    expect(row.url).toMatch(new RegExp(`^/api/photos/dish/${place.itemId}\\?v=[0-9a-f]{12}$`));

    const { GET } = await import("@/app/api/photos/[kind]/[id]/route");
    const get = (url: string, kind = "dish", id = place.itemId) =>
      GET(new Request(`http://localhost${url}`), { params: Promise.resolve({ kind, id }) });
    const res = await get(row.url as string);
    expect(await res.text()).toBe("not a real photo");
    expect(res.headers.get("content-type")).toBe("image/webp");
    expect(res.headers.get("cache-control")).toContain("immutable");
    // An old address must not pin a changed photo for a year.
    expect((await get("/x?v=old")).headers.get("cache-control")).not.toContain("immutable");
    expect((await get("/x", "dish", randomUUID())).status).toBe(404);
    expect((await get("/x", "dish", "nope")).status).toBe(404);
    expect((await get("/x", "staff")).status).toBe(404);
  });
});
