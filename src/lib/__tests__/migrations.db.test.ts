import { randomUUID } from "crypto";
import { readdirSync, readFileSync } from "fs";
import path from "path";
import { getTableName, is } from "drizzle-orm";
import { getTableConfig, PgTable } from "drizzle-orm/pg-core";
import postgres from "postgres";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import * as schema from "@/db/schema";
import { TEST_URL } from "./test-db";

const ID = randomUUID();
const DIR = path.join(process.cwd(), "src", "db", "migrations");
const tables = Object.values(schema).filter((value) => is(value, PgTable)) as PgTable[];

describe.skipIf(!TEST_URL)("migrations", () => {
  const name = `migrations_${randomUUID().slice(0, 8)}`;
  let admin: ReturnType<typeof postgres>;
  let sql: ReturnType<typeof postgres>;
  const runAll = async () => {
    for (const file of readdirSync(DIR).filter((f) => f.endsWith(".sql")).sort()) {
      await sql.unsafe(readFileSync(path.join(DIR, file), "utf8"));
    }
  };

  beforeAll(async () => {
    admin = postgres(TEST_URL, { max: 1, onnotice: () => {} });
    await admin.unsafe(`create database ${name}`);
    const url = new URL(TEST_URL);
    url.pathname = `/${name}`;
    sql = postgres(url.toString(), { max: 1, onnotice: () => {} });
  });
  afterAll(async () => {
    await sql.end();
    await admin.unsafe(`drop database ${name}`);
    await admin.end();
  });

  it("build an empty database, and change nothing the second time", async () => {
    await runAll();
    await runAll();
  });

  it("make the same columns, indexes and checks as schema.ts", async () => {
    for (const table of tables) {
      const { columns, indexes, checks } = getTableConfig(table);
      const tableName = getTableName(table);
      const real = await sql`
        select column_name from information_schema.columns
        where table_schema = 'public' and table_name = ${tableName}`;
      expect(real.map((c) => c.column_name).sort(), tableName).toEqual(
        columns.map((c) => c.name).sort(),
      );
      const realIndexes = await sql`
        select indexname from pg_indexes
        where schemaname = 'public' and tablename = ${tableName} and indexname like 'idx%'`;
      expect(realIndexes.map((i) => i.indexname).sort(), tableName).toEqual(
        indexes.map((i) => i.config.name).sort(),
      );
      const realChecks = await sql`
        select conname from pg_constraint
        where conrelid = ${tableName}::regclass and contype = 'c'`;
      expect(realChecks.map((c) => c.conname).sort(), tableName).toEqual(
        checks.map((c) => c.name).sort(),
      );
    }
  });

  it("refuse impossible amounts, and allow a refund", async () => {
    await sql`
      insert into accounts (id, email, password_hash, full_name)
      values (${ID}, 'a@test.dev', 'x', 'A')`;
    await sql`
      insert into restaurants (id, name, slug, phone, address, owner_account_id)
      values (${ID}, 'R', 'r', '1', 'x', ${ID})`;
    await sql`
      insert into restaurant_tables (id, restaurant_id, table_label, qr_token)
      values (${ID}, ${ID}, 'T', 'q')`;
    await sql`
      insert into table_sessions (id, restaurant_id, table_id, session_token)
      values (${ID}, ${ID}, ${ID}, 's')`;
    const pay = (amount: number, status: string) => sql`
      insert into payments (restaurant_id, table_id, table_session_id, method, status, amount)
      values (${ID}, ${ID}, ${ID}, 'PHYSICAL_CASH', ${status}, ${amount})`;
    await pay(10, "REQUESTED");
    await pay(-10, "PAID");
    await expect(pay(-10, "REQUESTED")).rejects.toThrow("payments_amount_check");
    await expect(pay(0, "PAID")).rejects.toThrow("payments_amount_check");
    await expect(sql`update restaurants set vat_percent = 101`).rejects.toThrow(
      "restaurants_vat_check",
    );
  });

  it("hide every row from a role that was granted a table by mistake", async () => {
    const role = `stranger_${randomUUID().slice(0, 8)}`;
    await sql.unsafe(`create role ${role}`);
    await sql.unsafe(`grant all on all tables in schema public to ${role}`);
    await sql.unsafe(`set role ${role}`);
    const seen = await sql`select id from restaurants`;
    const write = sql`
      insert into accounts (email, password_hash, full_name) values ('b@test.dev', 'x', 'B')`;
    await expect(write).rejects.toThrow("row-level security");
    await sql`reset role`;
    await sql.unsafe(`drop owned by ${role}`);
    await sql.unsafe(`drop role ${role}`);
    expect(seen).toHaveLength(0);

    // Every table, so a later migration cannot forget it.
    const open = await sql`
      select relname from pg_class
      where relnamespace = 'public'::regnamespace and relkind = 'r' and not relrowsecurity`;
    expect(open.map((t) => t.relname)).toEqual([]);
  });
});
