# Backup and restore

> **Not tested yet:** no backup of the live database has ever been restored. Do that once before the first real customer. A backup that was never restored is only a hope.

## What has to be saved

| What | Where | Why |
|---|---|---|
| The database | PostgreSQL | Everything: menus, photos, orders, payments, accounts |
| `AUTH_SECRET` | Password manager | Without it the shown PINs and Wi-Fi passwords cannot be read. See [settings](environment.md#if-you-change-auth_secret) |
| `src/db/migrations` | Git | Describes the tables |

There are no uploaded files anywhere else.

## Backups by Supabase

According to [Supabase](https://supabase.com/docs/guides/platform/backups), paid projects get a daily backup that is kept for 7 days on the Pro plan, and **free projects get none**. Look at your own project under Database, Backups.

A daily backup can lose up to a day of orders.

## Make one yourself

Do this before every migration, and regularly on a free project. You need `pg_dump` in the same version as the server or newer. Use the **direct or session** address and not the transaction pooler on port 6543.

```bash
pg_dump "<database address>" --schema=public --no-owner --no-privileges --format=custom --file=tableos-2026-12-28.dump
```

The file holds names, phone numbers and password hashes. Keep it encrypted, outside this folder, and never in git.

## Restore into an empty database

Never restore over the live database first. Restore into a new one and compare.

1. Create an empty database, for example a second Supabase project.
2. Load the file. A new database already has a `public` schema, so one message about that is fine.

   ```bash
   pg_restore --dbname="<new database address>" --no-owner --no-privileges tableos-2026-12-28.dump
   ```

3. Count a few tables in both databases.

   ```sql
   select (select count(*) from restaurants) restaurants,
          (select count(*) from orders) orders,
          (select count(*) from payments) payments,
          (select max(created_at) from orders) newest_order;
   ```

4. Check that the public roles of Supabase are still locked out. Every row must say `true`.

   ```sql
   select relname, relrowsecurity from pg_class
   where relnamespace = 'public'::regnamespace and relkind = 'r';
   ```

5. Start TableOS on your computer with this database and the **live** `AUTH_SECRET`. Sign in, open a menu, and look at a staff PIN and the sales.
6. Run `npm run db:migrate`. It should say `All migrations applied.` without applying one, unless the backup is older than the last migration.

If the live database is really lost, set `DATABASE_URL` on the host to the new one and deploy again. Printed QR codes keep working, because the table codes are in the backup.

## If only a little is lost

Restore into a second database as above, and copy only the missing rows by hand. Deleted dishes do not harm old orders: an order keeps its own copy of the name and the price.
