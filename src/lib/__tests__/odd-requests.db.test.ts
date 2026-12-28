import { randomUUID } from "crypto";
import bcrypt from "bcryptjs";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { encryptText } from "@/lib/crypto";
import { resetRateLimitForTest } from "@/lib/rate-limit";
import {
  connect,
  cookieMock,
  jsonRequest,
  makeAccount,
  makeRestaurant,
  params,
  signIn,
  type Sql,
  TEST_URL,
} from "./test-db";

vi.mock("next/headers", () => cookieMock);

const NUL = String.fromCharCode(0);

describe.skipIf(!TEST_URL)("requests that the app's own pages never send", () => {
  let sql: Sql;
  let place: Awaited<ReturnType<typeof makeRestaurant>>;
  let next = 0;
  const visit = () => place.visits[next++];
  type Visit = ReturnType<typeof visit>;

  const order = async (v: Visit, body: object = {}) =>
    (await import("@/app/api/guest/orders/route")).POST(
      jsonRequest({ ...v.guest, items: [{ menuItemId: place.itemId, quantity: 1 }], ...body }),
    );
  const guestView = async (guest: Record<string, string>) =>
    (await import("@/app/api/guest/session/route")).GET(
      new Request(`http://localhost/test?${new URLSearchParams(guest)}`),
    );
  const addTable = async () =>
    (await import("@/app/api/admin/tables/route")).POST(jsonRequest({ tableLabel: "New" }));
  const signUp = async (email: string, slug: string) => {
    const request = jsonRequest({
      restaurantName: "Twice",
      slug,
      phone: "01700000000",
      address: "Dhaka",
      ownerName: "Person",
      email,
      password: "only-for-tests-1",
    });
    request.headers.set("x-forwarded-for", randomUUID());
    return (await import("@/app/api/auth/register/route")).POST(request);
  };

  beforeAll(async () => {
    sql = connect();
    place = await makeRestaurant(sql, 12);
    await sql`
      update restaurants
      set wifi_ssid = 'Guest', wifi_password_enc = ${encryptText("wifi-for-tests")}
      where id = ${place.id}`;
  });
  beforeEach(async () => {
    resetRateLimitForTest();
    await signIn(place.owner.email);
  });
  afterAll(async () => {
    await sql.end();
  });

  it("opens the Wi-Fi only after someone on the staff confirmed an order", async () => {
    const v = visit();
    const { order: placed } = await (await order(v)).json();
    const pay = await (await import("@/app/api/guest/payment/route")).POST(
      jsonRequest({ ...v.guest, method: "PHYSICAL_CASH", amountOverride: 1 }),
    );
    expect(pay.status).toBe(201);
    const before = (await (await guestView(v.guest)).json()).wifi;
    expect(before.unlocked).toBe(false);
    expect(before.password).toBeNull();

    const confirmed = await (await import("@/app/api/staff/orders/[id]/route")).PATCH(
      jsonRequest({ status: "CONFIRMED" }),
      params(placed.id),
    );
    expect(confirmed.status).toBe(200);
    const after = await (await guestView(v.guest)).json();
    expect(after.wifi.password).toBe("wifi-for-tests");
    // The guest is still waiting to pay.
    expect(after.session.status).toBe("PAYMENT_REQUESTED");
  });

  it("answers 404 for an id that is not one", async () => {
    const [tables, categories, dishes, staff] = await Promise.all([
      import("@/app/api/admin/tables/[id]/route"),
      import("@/app/api/admin/categories/[id]/route"),
      import("@/app/api/admin/menu-items/[id]/route"),
      import("@/app/api/admin/staff/[id]/route"),
    ]);
    const answers = [
      await tables.PATCH(jsonRequest({ capacity: 2 }), params("abc")),
      await tables.DELETE(jsonRequest({}), params("abc")),
      await categories.PATCH(jsonRequest({ name: "Rice" }), params("abc")),
      await categories.DELETE(jsonRequest({}), params("abc")),
      await dishes.PATCH(jsonRequest({ name: "Rice" }), params("abc")),
      await dishes.DELETE(jsonRequest({}), params("abc")),
      await staff.PATCH(jsonRequest({ isActive: true }), params("abc")),
    ];
    expect(answers.map((a) => a.status)).toEqual(Array(7).fill(404));

    const admin = await makeAccount(sql);
    await sql`update accounts set global_role = 'SUPER_ADMIN' where id = ${admin.id}`;
    await signIn(admin.email);
    const { PATCH } = await import("@/app/api/super-admin/restaurants/[id]/route");
    const res = await PATCH(jsonRequest({ maxTables: 5 }), params("abc"));
    expect(res.status).toBe(404);
  });

  it("does not break when nothing is asked to change", async () => {
    const [tables, categories, staff] = await Promise.all([
      import("@/app/api/admin/tables/[id]/route"),
      import("@/app/api/admin/categories/[id]/route"),
      import("@/app/api/admin/staff/[id]/route"),
    ]);
    const [category] = await sql`
      select id from menu_categories where restaurant_id = ${place.id} limit 1`;
    const answers = [
      await tables.PATCH(jsonRequest({ regenerateQr: false }), params(place.visits[0].tableId)),
      await categories.PATCH(jsonRequest({}), params(category.id)),
      await staff.PATCH(jsonRequest({}), params(place.ownerStaffId)),
    ];
    expect(answers.map((a) => a.status)).toEqual([200, 400, 400]);
  });

  it("refuses a character that the database cannot store", async () => {
    const v = visit();
    expect((await order(v, { notes: `a${NUL}b` })).status).toBe(400);
    expect((await guestView({ ...v.guest, slug: `a${NUL}b` })).status).toBe(400);
    const { resolveOrCreateTableSession } = await import("@/lib/table-session");
    expect((await resolveOrCreateTableSession(`a${NUL}b`, "x")).status).toBe(
      "RESTAURANT_UNAVAILABLE",
    );
  });

  it("refuses an order that is too large to be real", async () => {
    const [dear] = await sql`
      insert into menu_items (restaurant_id, category_id, name, price)
      select ${place.id}, category_id, 'Dear', '500000' from menu_items
      where id = ${place.itemId} returning id`;
    const items = Array(40).fill({ menuItemId: dear.id, quantity: 30 });
    const res = await order(visit(), { items });
    expect(res.status).toBe(400);
  });

  it("signs up once when the button is pressed twice", async () => {
    const tag = randomUUID().slice(0, 8);
    const email = `${tag}@test.dev`;
    const same = await Promise.all([signUp(email, `a-${tag}`), signUp(email, `a-${tag}`)]);
    expect(same.map((r) => r.status).sort()).toEqual([201, 409]);
    const code = await Promise.all([
      signUp(`x${email}`, `b-${tag}`),
      signUp(`y${email}`, `b-${tag}`),
    ]);
    expect(code.map((r) => r.status).sort()).toEqual([201, 409]);
    const refused = await code.find((r) => r.status === 409)?.json();
    expect(refused.error).toContain("code");
  });

  it("does not sell from a hidden menu section", async () => {
    const [section] = await sql`
      insert into menu_categories (restaurant_id, name, is_active)
      values (${place.id}, 'Hidden', false) returning id`;
    const [dish] = await sql`
      insert into menu_items (restaurant_id, category_id, name, price)
      values (${place.id}, ${section.id}, 'Old', '100') returning id`;
    const v = visit();
    const res = await order(v, { items: [{ menuItemId: dish.id, quantity: 1 }] });
    expect(res.status).toBe(409);
    const { itemAvailability } = await (await guestView(v.guest)).json();
    expect(itemAvailability[dish.id]).toBe(false);
    expect(itemAvailability[place.itemId]).toBe(true);
  });

  it("keeps the table limit when many are added at once", async () => {
    const { PATCH } = await import("@/app/api/admin/tables/[id]/route");
    const active = async () => {
      const [{ count }] = await sql`
        select count(*)::int from restaurant_tables
        where restaurant_id = ${place.id} and is_active`;
      return count as number;
    };
    // The first rounds also open the connections that let requests overlap.
    for (let round = 0; round < 5; round++) {
      const limit = (await active()) + 1;
      await sql`update restaurants set max_tables = ${limit} where id = ${place.id}`;
      const [off] = await sql`
        insert into restaurant_tables (restaurant_id, table_label, qr_token, is_active)
        values (${place.id}, 'Off', ${randomUUID()}, false) returning id`;
      const answers = await Promise.all([
        ...Array.from({ length: 5 }, addTable),
        PATCH(jsonRequest({ isActive: true }), params(off.id)),
      ]);
      expect(await active()).toBe(limit);
      expect(answers.filter((a) => a.status === 403)).toHaveLength(5);
    }
  });

  it("checks a password also for an email it does not know", async () => {
    const compare = vi.spyOn(bcrypt, "compare");
    const res = await signIn(`${randomUUID()}@test.dev`, "wrong");
    expect(res.status).toBe(401);
    expect(compare).toHaveBeenCalledTimes(1);
    // As much work as a real one, or the time still tells them apart.
    const { hashSecret } = await import("@/lib/auth");
    expect(bcrypt.getRounds(compare.mock.calls[0][1] as string)).toBe(
      bcrypt.getRounds(await hashSecret("x")),
    );
    expect(await compare.mock.results[0].value).toBe(false);
    compare.mockRestore();
  });
});
