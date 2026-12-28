import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { resetRateLimitForTest } from "@/lib/rate-limit";
import {
  connect,
  cookieMock,
  jar,
  jsonRequest,
  makeAccount,
  makeRestaurant,
  signIn,
  type Sql,
  TEST_URL,
} from "./test-db";

vi.mock("next/headers", () => cookieMock);

const COOKIE = "tableos_session";
const OLD = "only-for-tests-1";
const NEW = "only-for-tests-2-longer";

describe.skipIf(!TEST_URL)("own email and password", () => {
  let sql: Sql;
  let place: Awaited<ReturnType<typeof makeRestaurant>>;

  const session = async () => (await import("@/lib/auth")).getVerifiedSession();
  const change = async (body: unknown) =>
    (await import("@/app/api/account/credentials/route")).PATCH(jsonRequest(body));
  const makeSuperAdmin = async () => {
    const account = await makeAccount(sql);
    await sql`update accounts set global_role = 'SUPER_ADMIN' where id = ${account.id}`;
    return account;
  };

  beforeAll(() => {
    sql = connect();
  });
  beforeEach(async () => {
    resetRateLimitForTest();
    jar.clear();
    place = await makeRestaurant(sql, 1);
  });
  afterAll(async () => {
    await sql.end();
  });

  it("changes the password, keeps this browser in and ends the others", async () => {
    const elsewhere = jar.get(COOKIE) as string;
    await signIn(place.owner.email);
    expect((await change({ currentPassword: OLD, newPassword: NEW })).status).toBe(200);
    expect(await session()).toMatchObject({ staff: { role: "OWNER" } });

    jar.set(COOKIE, elsewhere);
    expect(await session()).toBeNull();
    expect((await signIn(place.owner.email, OLD)).status).toBe(401);
    expect((await signIn(place.owner.email, NEW)).status).toBe(200);
  });

  it("changes the email, and only the new one signs in", async () => {
    const email = `new-${place.slug}@test.dev`;
    const response = await change({ currentPassword: OLD, email: email.toUpperCase() });
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ email });
    expect(await session()).toMatchObject({ account: { email } });
    expect((await signIn(place.owner.email)).status).toBe(401);
    expect((await signIn(email)).status).toBe(200);
  });

  it("changes nothing without the right current password, and stops guessing", async () => {
    const seen: number[] = [];
    for (let i = 0; i < 12; i++) {
      seen.push((await change({ currentPassword: `wrong-${i}`, newPassword: NEW })).status);
    }
    expect(seen.slice(0, 10).every((status) => status === 422)).toBe(true);
    expect(seen.slice(-1)).toEqual([429]);
    expect((await signIn(place.owner.email, OLD)).status).toBe(200);
  });

  it("refuses an email that is in use and values that make no sense", async () => {
    const other = await makeAccount(sql);
    expect((await change({ currentPassword: OLD, email: other.email })).status).toBe(409);
    for (const body of [
      { currentPassword: OLD },
      { currentPassword: OLD, email: "not-an-email" },
      { currentPassword: OLD, newPassword: "short" },
      { currentPassword: OLD, newPassword: "ক".repeat(25) },
      { newPassword: NEW },
    ]) {
      expect((await change(body)).status).toBe(400);
    }
    expect((await signIn(place.owner.email, OLD)).status).toBe(200);
  });

  it("lets a super admin change their own, with a longer password", async () => {
    const admin = await makeSuperAdmin();
    await signIn(admin.email);
    expect((await change({ currentPassword: OLD, newPassword: "elevenchars" })).status).toBe(400);
    expect((await change({ currentPassword: OLD, newPassword: NEW })).status).toBe(200);
    expect(await session()).toMatchObject({ kind: "SUPER_ADMIN" });
    expect((await signIn(admin.email, NEW)).status).toBe(200);
  });

  it("does not let support view or a signed-out visitor touch the owner's sign-in", async () => {
    const admin = await makeSuperAdmin();
    await signIn(admin.email);
    const { POST } = await import("@/app/api/super-admin/support-view/route");
    expect((await POST(jsonRequest({ restaurantId: place.id }))).status).toBe(200);
    expect((await change({ currentPassword: OLD, newPassword: NEW })).status).toBe(403);
    jar.clear();
    expect((await change({ currentPassword: OLD, newPassword: NEW })).status).toBe(401);
  });
});

describe.skipIf(!TEST_URL)("demo restaurant", () => {
  let sql: Sql;
  let admin: { id: string; email: string };

  const route = () => import("@/app/api/super-admin/demo/route");
  const remove = async () => (await route()).DELETE();
  /** Rows of one restaurant in every table. Other test files write here as well. */
  const count = async (restaurantId: string) => {
    const tables = await sql`
      select table_name as name from information_schema.columns
      where table_schema = 'public' and column_name = 'restaurant_id'`;
    const counts: Record<string, number> = {};
    for (const { name } of tables) {
      const [row] = await sql`
        select count(*)::int as n from ${sql(name)} where restaurant_id = ${restaurantId}`;
      counts[name] = row.n;
    }
    return counts;
  };
  const total = (counts: Record<string, number>) =>
    Object.values(counts).reduce((sum, n) => sum + n, 0);

  beforeAll(async () => {
    sql = connect();
    admin = await makeAccount(sql);
    await sql`update accounts set global_role = 'SUPER_ADMIN' where id = ${admin.id}`;
  });
  beforeEach(async () => {
    resetRateLimitForTest();
    jar.clear();
    await signIn(admin.email);
    await remove();
  });
  afterAll(async () => {
    await remove();
    await sql.end();
  });

  it("is only for the super admin", async () => {
    await makeRestaurant(sql, 1);
    const { DELETE, GET, POST } = await route();
    for (const handler of [GET, POST, DELETE]) expect((await handler()).status).toBe(403);
  });

  it("adds one complete restaurant, however often the button is pressed", async () => {
    const { GET, POST } = await route();
    const answers = await Promise.all([POST(), POST(), POST()]);
    expect(answers.map((a) => a.status).sort()).toEqual([201, 409, 409]);
    const { demo } = await answers.find((a) => a.status === 201)!.json();
    expect(await (await GET()).json()).toEqual({ demo });

    expect(demo.staff.map((s: { role: string }) => s.role).sort()).toEqual(
      ["KITCHEN", "KITCHEN", "MANAGER", "WAITER", "WAITER"],
    );
    expect(new Set(demo.staff.map((s: { pin: string }) => s.pin)).size).toBe(5);
    const [row] = await sql`
      select subscription_status, plan_ends_at, wifi_ssid, address,
        (select count(*)::int from restaurant_tables where restaurant_id = r.id) as tables,
        (select count(*)::int from menu_items where restaurant_id = r.id) as dishes,
        (select count(*)::int from reviews where restaurant_id = r.id) as reviews
      from restaurants r where id = ${demo.id}`;
    expect(row).toMatchObject({ subscription_status: "ACTIVE", plan_ends_at: null, tables: 6 });
    expect(row.dishes).toBeGreaterThanOrEqual(8);
    expect(row.reviews).toBeGreaterThan(0);

    // Every past bill is paid exactly, and no table is left open.
    const [bills] = await sql`
      select count(*) filter (where o.total <> p.total)::int as wrong,
        count(*) filter (where s.status <> 'CLOSED')::int as open
      from table_sessions s
      join (select table_session_id id, sum(total_amount) total from orders group by 1) o on o.id = s.id
      join (select table_session_id id, sum(amount) total from payments group by 1) p on p.id = s.id
      where s.restaurant_id = ${demo.id}`;
    expect(bills).toEqual({ wrong: 0, open: 0 });
  });

  it("works for the owner, the staff, the kitchen and a guest", async () => {
    const { POST } = await route();
    const { demo } = await (await POST()).json();

    expect(await (await signIn(demo.ownerEmail, demo.ownerPassword)).json()).toMatchObject({
      redirectTo: "/admin",
    });
    const { getRestaurantSalesReport } = await import("@/lib/sales-analytics");
    const report = await getRestaurantSalesReport(demo.id, "all");
    expect(report.totalSales).toBeGreaterThan(0);
    expect(report.dailyTrend.length).toBeGreaterThan(3);

    // Everyone gets a phone from the owner and signs in with their own PIN.
    const links = await import("@/app/api/admin/staff-devices/route");
    const { POST: link } = await import("@/app/api/auth/staff-device/route");
    const { POST: staffLogin } = await import("@/app/api/auth/staff-login/route");
    const { getVerifiedSession } = await import("@/lib/auth");
    for (const { name, pin, role } of demo.staff) {
      await signIn(demo.ownerEmail, demo.ownerPassword);
      const [{ id: staffId }] = await sql`
        select id from staff_members where restaurant_id = ${demo.id} and name = ${name}`;
      const { code } = await (await links.POST(jsonRequest({ staffId }))).json();
      expect((await link(jsonRequest({ code }))).status).toBeLessThan(300);
      expect((await staffLogin(jsonRequest({ pin }))).status, role).toBe(200);
      expect(await getVerifiedSession()).toMatchObject({ staff: { role } });
    }

    const [, , slug, qrToken] = demo.menuPath.split("/");
    const { resolveOrCreateTableSession } = await import("@/lib/table-session");
    const visit = await resolveOrCreateTableSession(slug, qrToken);
    if (visit.status !== "OK") throw new Error(visit.status);
    const [dish] = await sql`
      select id from menu_items m where restaurant_id = ${demo.id} and is_available
        and not exists (select 1 from menu_item_variants v where v.menu_item_id = m.id) limit 1`;
    const { POST: order } = await import("@/app/api/guest/orders/route");
    const ordered = await order(
      jsonRequest({
        slug,
        qrToken,
        sessionToken: visit.session.sessionToken,
        items: [{ menuItemId: dish.id, quantity: 2 }],
      }),
    );
    expect(ordered.status).toBe(201);
  });

  it("removes every row of the demo and nothing of anyone else", async () => {
    const other = await makeRestaurant(sql, 2);
    await signIn(admin.email);
    const before = await count(other.id);
    const { GET, POST } = await route();
    const { demo } = await (await POST()).json();
    expect(total(await count(demo.id))).toBeGreaterThan(60);
    const [{ owner }] = await sql`
      select owner_account_id as owner from restaurants where id = ${demo.id}`;
    const orderIds = (await sql`select id from orders where restaurant_id = ${demo.id}`).map(
      (row) => row.id as string,
    );

    // A changed code and email must not make it a stranger.
    await sql`update restaurants set slug = ${`x-${demo.id}`}, name = 'Renamed' where id = ${demo.id}`;
    await sql`update accounts set email = ${`x-${demo.id}@test.dev`} where id = ${owner}`;

    expect((await remove()).status).toBe(200);
    expect(total(await count(demo.id))).toBe(0);
    const [left] = await sql`
      select (select count(*)::int from restaurants where id = ${demo.id}) as restaurant,
        (select count(*)::int from accounts where id = ${owner}) as account,
        (select count(*)::int from order_items where order_id in ${sql(orderIds)}) as items`;
    expect(left).toEqual({ restaurant: 0, account: 0, items: 0 });

    expect(await count(other.id)).toEqual(before);
    expect((await signIn(other.owner.email)).status).toBe(200);
    await signIn(admin.email);
    expect(await (await GET()).json()).toEqual({ demo: null });
    expect((await remove()).status).toBe(404);
  });

  it("says when the owner's password is no longer the first one", async () => {
    const { GET, POST } = await route();
    const { demo } = await (await POST()).json();
    await sql`update accounts set password_hash = 'x' where email = ${demo.ownerEmail}`;
    expect((await (await GET()).json()).demo.ownerPassword).toBeNull();
  });
});
