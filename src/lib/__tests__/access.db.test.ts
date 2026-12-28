import bcrypt from "bcryptjs";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { resetRateLimitForTest } from "@/lib/rate-limit";
import {
  connect,
  cookieMock,
  jar,
  jsonRequest,
  makeAccount,
  makeRestaurant,
  params,
  signIn,
  type Sql,
  TEST_URL,
} from "./test-db";

vi.mock("next/headers", () => cookieMock);

const COOKIE = "tableos_session";

describe.skipIf(!TEST_URL)("who gets in, and what they may change", () => {
  let sql: Sql;
  let place: Awaited<ReturnType<typeof makeRestaurant>>;
  let manager: { id: string; email: string; staffId: string };
  let waiterId: string;

  const addStaff = async (role: string, accountId: string | null = null) => {
    const [row] = await sql`
      insert into staff_members (restaurant_id, account_id, name, role)
      values (${place.id}, ${accountId}, ${role}, ${role}) returning id`;
    return row.id as string;
  };
  const session = async () => (await import("@/lib/auth")).getVerifiedSession();

  beforeAll(async () => {
    sql = connect();
    place = await makeRestaurant(sql, 3);
    const account = await makeAccount(sql);
    manager = { ...account, staffId: await addStaff("MANAGER", account.id) };
    waiterId = await addStaff("WAITER");
  });
  beforeEach(async () => {
    resetRateLimitForTest();
    await signIn(place.owner.email);
  });
  afterAll(async () => {
    await sql.end();
  });

  it("stops password guessing from many addresses, on every server", async () => {
    const { email } = await makeAccount(sql);
    const seen: number[] = [];
    for (let i = 0; i < 34; i++) {
      // Another server has its own memory, so clearing it must not help.
      resetRateLimitForTest();
      seen.push((await signIn(email, "wrong", `10.1.0.${i}`)).status);
    }
    expect(seen.slice(0, 20).every((status) => status === 401)).toBe(true);
    expect(seen.slice(-3)).toEqual([429, 429, 429]);
  });

  it("does not believe an address that the visitor wrote", async () => {
    const { getClientIp } = await import("@/lib/utils");
    const headers = new Headers({ "x-forwarded-for": "1.1.1.1, 203.0.113.7" });
    expect(getClientIp(headers)).toBe("203.0.113.7");
  });

  it("does not count right passwords", async () => {
    const { email } = await makeAccount(sql);
    for (let i = 0; i < 12; i++) expect((await signIn(email)).status).not.toBe(429);
  });

  it("ends a session at sign out, also for a copied cookie", async () => {
    const copy = jar.get(COOKIE) as string;
    expect(await session()).not.toBeNull();
    await (await import("@/app/api/auth/logout/route")).POST();
    jar.set(COOKIE, copy);
    expect(await session()).toBeNull();
    // Only that one ends.
    await signIn(place.owner.email);
    expect(await session()).not.toBeNull();
  });

  it("ends every session when the password or the PIN changes", async () => {
    await signIn(manager.email);
    expect(await session()).not.toBeNull();
    const [old] = await sql`select password_hash h from accounts where id = ${manager.id}`;
    await sql`update accounts set password_hash = ${bcrypt.hashSync("another-one", 4)}
      where id = ${manager.id}`;
    expect(await session()).toBeNull();
    await sql`update accounts set password_hash = ${old.h} where id = ${manager.id}`;
  });

  it("leaves owner and manager PINs, managers and the code to the owner", async () => {
    const staff = await import("@/app/api/admin/staff/route");
    const one = await import("@/app/api/admin/staff/[id]/route");
    const settings = await import("@/app/api/admin/restaurant/route");
    const change = async (id: string, body: object) =>
      (await one.PATCH(jsonRequest(body), params(id))).status;
    const code = async (slug: string) =>
      (await settings.PATCH(jsonRequest({ slug, vatPercent: 5 }))).status;
    const pin = () => String(1000 + Math.floor(Math.random() * 8999));

    expect(await change(manager.staffId, { pin: "7391" })).toBe(200);
    await signIn(manager.email);
    expect(await change(place.ownerStaffId, { pin: pin() })).toBe(403);
    expect(await change(manager.staffId, { pin: pin() })).toBe(403);
    expect(await change(manager.staffId, { isActive: false })).toBe(403);
    expect(await change(waiterId, { pin: "2846" })).toBe(200);
    const add = async (role: string) =>
      (await staff.POST(jsonRequest({ name: "New one", role, pin: pin() }))).status;
    expect(await add("MANAGER")).toBe(403);
    expect(await add("WAITER")).toBe(201);

    const { staff: list } = await (await staff.GET()).json();
    const pinOf = (id: string) => list.find((row: { id: string }) => row.id === id).pin;
    expect(pinOf(manager.staffId)).toBeNull();
    expect(pinOf(waiterId)).toBe("2846");

    expect(await code("another-code")).toBe(403);
    expect(await code(place.slug)).toBe(200);
    await signIn(place.owner.email);
    expect(await code(place.slug)).toBe(200);
  });

  it("never deletes a table that has orders, and only the owner deletes", async () => {
    const { DELETE, PATCH } = await import("@/app/api/admin/tables/[id]/route");
    const { POST } = await import("@/app/api/guest/orders/route");
    const [used, unused] = place.visits;
    const placed = await POST(
      jsonRequest({ ...used.guest, items: [{ menuItemId: place.itemId, quantity: 1 }] }),
    );
    expect(placed.status).toBe(201);
    const remove = async (id: string) =>
      (await DELETE(new Request("http://localhost"), params(id))).status;
    expect(await remove(used.tableId)).toBe(409);
    const [{ n }] = await sql`
      select count(*)::int n from orders where table_id = ${used.tableId}`;
    expect(n).toBe(1);

    // Guests with an open bill must not vanish from the waiter's screen.
    const off = async (id: string) =>
      (await PATCH(jsonRequest({ isActive: false }), params(id))).status;
    expect(await off(used.tableId)).toBe(409);

    await signIn(manager.email);
    expect(await remove(unused.tableId)).toBe(403);
    await signIn(place.owner.email);
    expect(await remove(unused.tableId)).toBe(200);
  });

  it("frees a place in the plan when a table is turned off", async () => {
    const { POST } = await import("@/app/api/admin/tables/route");
    const { PATCH } = await import("@/app/api/admin/tables/[id]/route");
    const [{ n }] = await sql`
      select count(*)::int n from restaurant_tables
      where restaurant_id = ${place.id} and is_active`;
    await sql`update restaurants set max_tables = ${n} where id = ${place.id}`;
    const add = async () => (await POST(jsonRequest({ tableLabel: "New" }))).status;
    const id = place.visits[2].tableId;
    const turn = async (isActive: boolean) =>
      (await PATCH(jsonRequest({ isActive }), params(id))).status;
    expect(await add()).toBe(403);
    expect(await turn(false)).toBe(200);
    expect(await add()).toBe(201);
    expect(await turn(true)).toBe(403);
    await sql`update restaurants set max_tables = 100 where id = ${place.id}`;
  });

  it("refuses a huge body before reading all of it", async () => {
    const { POST } = await import("@/app/api/guest/orders/route");
    let sent = 0;
    const chunk = new TextEncoder().encode(" ".repeat(50_000));
    const body = new ReadableStream({
      pull(controller) {
        sent += 1;
        if (sent > 100) controller.close();
        else controller.enqueue(chunk);
      },
    });
    const res = await POST(
      new Request("http://localhost/test", {
        method: "POST",
        body,
        duplex: "half",
      } as RequestInit),
    );
    expect(res.status).toBe(400);
    expect(sent).toBeLessThan(8);
  });
});
