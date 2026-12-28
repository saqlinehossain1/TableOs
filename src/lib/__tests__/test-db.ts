import { randomUUID } from "crypto";
import bcrypt from "bcryptjs";
import postgres from "postgres";

/**
 * Tests that need a real Postgres. They write data, so they only accept a
 * database on this computer, and they are skipped when none is given:
 *   TEST_DATABASE_URL=postgres://postgres@127.0.0.1:5432/tableos_test npm test
 * Run `npm run db:migrate` on that empty database first.
 */
export const TEST_URL = process.env.TEST_DATABASE_URL ?? "";
if (TEST_URL && !["localhost", "127.0.0.1"].includes(new URL(TEST_URL).hostname)) {
  throw new Error("TEST_DATABASE_URL must be a database on this computer.");
}

/** Stands in for the browser's cookies. */
export const jar = new Map<string, string>();
export const cookieMock = {
  cookies: async () => ({
    get: (name: string) =>
      jar.has(name) ? { name, value: jar.get(name) as string } : undefined,
    set: (name: string, value: string) => void jar.set(name, value),
    delete: (name: string) => void jar.delete(name),
  }),
};

export function connect() {
  process.env.DATABASE_URL = TEST_URL;
  process.env.AUTH_SECRET = "test-secret-key-at-least-32-characters-long";
  return postgres(TEST_URL, { max: 4, onnotice: () => {} });
}
export type Sql = ReturnType<typeof connect>;

const PASSWORD = "only-for-tests-1";
const PASSWORD_HASH = bcrypt.hashSync(PASSWORD, 4);

/** Signs in through the real route, so the jar holds a real cookie. */
export async function signIn(email: string, password = PASSWORD, ip = "10.0.0.1") {
  const { POST } = await import("@/app/api/auth/login/route");
  const request = jsonRequest({ email, password });
  request.headers.set("x-forwarded-for", ip);
  return POST(request);
}

export async function makeAccount(sql: Sql) {
  const email = `${randomUUID().slice(0, 8)}@test.dev`;
  const [account] = await sql`
    insert into accounts (email, password_hash, full_name)
    values (${email}, ${PASSWORD_HASH}, 'Person') returning id`;
  return { id: account.id as string, email };
}

export async function makeRestaurant(sql: Sql, tableCount: number) {
  const tag = randomUUID().slice(0, 8);
  const account = await makeAccount(sql);
  const [restaurant] = await sql`
    insert into restaurants (name, slug, phone, address, owner_account_id, subscription_status, max_tables)
    values ('Test', ${`t-${tag}`}, '1', 'x', ${account.id}, 'ACTIVE', 100) returning id, slug`;
  const [owner] = await sql`
    insert into staff_members (restaurant_id, account_id, name, role)
    values (${restaurant.id}, ${account.id}, 'Owner', 'OWNER') returning id`;
  const [category] = await sql`
    insert into menu_categories (restaurant_id, name)
    values (${restaurant.id}, 'Rice') returning id`;
  const [item] = await sql`
    insert into menu_items (restaurant_id, category_id, name, price)
    values (${restaurant.id}, ${category.id}, 'Kacchi', '300') returning id`;

  const visits = [];
  for (let n = 1; n <= tableCount; n++) {
    const qrToken = `qr-${randomUUID()}`;
    const sessionToken = `s-${randomUUID()}`;
    const [table] = await sql`
      insert into restaurant_tables (restaurant_id, table_label, qr_token)
      values (${restaurant.id}, ${`T${n}`}, ${qrToken}) returning id`;
    const [session] = await sql`
      insert into table_sessions (restaurant_id, table_id, session_token)
      values (${restaurant.id}, ${table.id}, ${sessionToken}) returning id`;
    visits.push({
      sessionId: session.id as string,
      tableId: table.id as string,
      guest: { slug: restaurant.slug as string, qrToken, sessionToken },
    });
  }

  await signIn(account.email);
  return {
    id: restaurant.id as string,
    slug: restaurant.slug as string,
    owner: account,
    ownerStaffId: owner.id as string,
    itemId: item.id as string,
    visits,
  };
}

export const jsonRequest = (body: unknown) =>
  new Request("http://localhost/test", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
export const params = (id: string) => ({ params: Promise.resolve({ id }) });
