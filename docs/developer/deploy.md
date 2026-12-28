# Deploy

TableOS is a normal Next.js app with one PostgreSQL database. It keeps no files on the server: uploaded photos are in the database. Any host that runs Next.js 15 works. The code is prepared for Vercel and Supabase.

> **Not tested yet:** TableOS has been built and tested on a developer computer, and never on a real host. Go through the check at the end with your own phone before you invite a restaurant.

## First time

1. Create the PostgreSQL database. With Supabase, choose a region near Bangladesh.
2. On your computer, set `DATABASE_URL` in `.env.local` to the new database and create the tables:

   ```bash
   npm run db:migrate
   ```

3. Create the super admin with `npm run db:seed`, then clear `SUPER_ADMIN_PASSWORD` in the file again.
4. On the host, set `DATABASE_URL`, `AUTH_SECRET` and `SITE_URL`. Make a new `AUTH_SECRET` for the live site, and keep a copy of it.
5. Deploy. Build command `npm run build`, Node.js 22 or newer.
6. Set up [backups](backup.md) and restore one as a test.

## Every later version

```mermaid
flowchart LR
  A[Change] --> B[typecheck, lint, test, build]
  B --> C{New migration file?}
  C -- no --> F[Deploy]
  C -- yes --> D[Make a backup]
  D --> E[npm run db:migrate]
  E --> F
  F --> G[Check the live site]
```

Migrate before you deploy. The new code may need a column that is not there yet, while the old code does not mind an extra one. So a migration should only add things. Remove an old column in a later version, when no running code reads it.

`npm run db:migrate` changes the database that `DATABASE_URL` points at. Look at that line first.

GitHub Actions runs the same checks on every pull request and on every push to `main` ([check.yml](../../.github/workflows/check.yml)). It does not deploy anything.

## Limits that depend on the host

- **Address of the visitor.** `getClientIp` in `src/lib/utils.ts` takes the last entry of `x-forwarded-for`, which is the one your host adds. If you put another proxy such as Cloudflare in front, everyone would share that proxy's address, and the limits per address would hit all of them together. Change that function first.
- **Limits in memory.** Sign-in tries are counted in the database. The lighter limits for guests are counted in the memory of one server, so with several servers a guest gets a little more.
- **Region.** `vercel.json` runs the server in Tokyo (`hnd1`), because the live database is there (`ap-northeast-1`). If the database moves, change both. Far apart, every page gets slow.
- **Connections.** Each server opens up to 10 database connections (`src/db/index.ts`).

## Check the live site

1. `/` opens over `https`, and `/robots.txt` and `/sitemap.xml` show your own address.
2. Sign in as the super admin. Register a test restaurant, approve it and suspend it at the end.
3. In its admin, add a dish, a table and a waiter. Link a real phone and sign in with the PIN.
4. Scan the table's QR code with another phone. Order, confirm, cook, serve, pay and close the table.
5. Share the address of the site in WhatsApp, and see whether the preview shows the picture.

## When a request fails

The server writes one line for each request that broke:

```json
{"event":"request_failed","at":"2026-12-28T10:00:00.000Z","method":"POST","route":"/api/guest/orders","error":"Error","code":"08006","digest":"123"}
```

Search the host's log for `request_failed`. The line never holds an address, a table code or what someone typed. No monitoring service is connected, so nobody gets a message by themselves.
