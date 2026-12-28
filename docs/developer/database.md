# Database

PostgreSQL, read and written through Drizzle. The live one is on Supabase, but nothing depends on Supabase itself. [`schema.ts`](../../src/db/schema.ts) has every column. This page explains what the tables are for.

## How they belong together

```mermaid
erDiagram
  accounts ||--o{ restaurants : owns
  accounts |o--o{ staff_members : "signs in as"
  restaurants ||--o{ staff_members : employs
  restaurants ||--o{ staff_devices : links
  staff_members |o--o{ staff_devices : uses
  restaurants ||--o{ menu_categories : has
  menu_categories ||--o{ menu_items : holds
  menu_items ||--o{ menu_item_variants : "comes in"
  restaurants ||--o{ restaurant_tables : has
  restaurant_tables ||--o{ table_sessions : "is used in"
  table_sessions ||--o{ orders : gets
  orders ||--|{ order_items : lists
  menu_items |o--o{ order_items : "was copied to"
  table_sessions ||--o{ payments : gets
  table_sessions ||--o{ waiter_calls : gets
  table_sessions ||--o| reviews : gets
  table_sessions ||--o| unpaid_closings : "may end in"
  table_sessions ||--o{ order_requests : remembers
  restaurants ||--o{ subscription_payments : sends
  restaurants |o--o{ audit_logs : "is named in"
```

Almost every table also has a `restaurant_id`, so each query can filter by it.

## The tables

| Table | One row is | Good to know |
|---|---|---|
| `accounts` | A person with an email and password | `global_role` is `SUPER_ADMIN` or `USER` |
| `restaurants` | A restaurant, its settings and its plan | `slug` is unique. `plan_ends_at` empty means no end. The room is in `floor_layout` |
| `staff_members` | A person in a restaurant | The PIN is stored twice: `pin_hash` for signing in, `pin_encrypted` to show it in the admin |
| `staff_devices` | A linked phone, or a link code that waits | `linked_at` empty means it is still a code. `staff_id` empty means a shared tablet |
| `menu_categories`, `menu_items`, `menu_item_variants` | A section, a dish, a size | A size adds `price_delta` to the price. `image_url` holds a link or the photo itself |
| `restaurant_tables` | A table with its place on the plan | `qr_token` is the secret in the QR code |
| `table_sessions` | One visit at a table | At most one that is not `CLOSED` for each table |
| `orders`, `order_items` | An order and its lines | Names and prices are copies. The number counts up in each restaurant |
| `order_requests` | An id that a phone sent with an order | Stops the same order from arriving twice |
| `waiter_calls` | A guest calling | `OPEN`, `ACKNOWLEDGED`, `RESOLVED` |
| `payments` | Money from a guest | `REQUESTED`, `PAID`, `CANCELLED`. A refund is `PAID` and below zero |
| `unpaid_closings` | A table closed before all was paid | Amount, reason and who closed it |
| `reviews` | Feedback after a meal | One for each visit |
| `subscription_payments` | Money from a restaurant for its plan | `PENDING`, `CONFIRMED`, `REJECTED`. One waiting at a time |
| `audit_logs` | Something the super admin did | `metadata` is JSON text. A `DEMO_ADDED` row is what marks a restaurant as the demo |
| `signed_out_sessions` | A session that was ended early | Old rows clear themselves |
| `rate_limits` | A count of wrong tries | The key is a hash |
| `_tableos_migrations` | A migration that ran | Made by `migrate.ts` |

## What is deleted along with something

- A restaurant takes everything of its own along, except the owner's account. No button deletes a real restaurant. Deleting the demo restaurant also removes its owner's account.
- An account that owns a restaurant or stands in the log cannot be deleted.
- A category takes its dishes along, and a dish its sizes. Old orders keep their copy.
- A person who is removed leaves their name empty in old orders and payments. The app never removes people, it turns their access off.

## Rules the database enforces

- One open visit for each table, one review for each visit, and no order number twice in a restaurant.
- A TrxID is used once, unless the payment was rejected.
- No price, order amount or quantity below what makes sense, a rating from 1 to 5, VAT from 0 to 100.
- Row level security is on for every table without a policy. See [roles](roles.md#where-it-is-checked).

## Changing it

1. Add a file to `src/db/migrations` with the next number, such as `0011_what_it_does.sql`. Write it so that running it twice does no harm, for example with `IF NOT EXISTS`.
2. Make the same change in `schema.ts`.
3. A new table also needs `ALTER TABLE ... ENABLE ROW LEVEL SECURITY`.
4. Run `npm run db:migrate` on a local database, then the tests. `migrations.db.test.ts` compares the files with `schema.ts`.
5. For the live database follow [Deploy](deploy.md#every-later-version).

Each file runs in one transaction and is noted in `_tableos_migrations`. If it fails, nothing of it stays. Never change a file that has already run: write a new one.

`npm run db:generate` (Drizzle) writes into `drizzle/`, which is not what runs. Use it at most as a draft.

## The migrations so far

| File | What it brought |
|---|---|
| `0000_base.sql` | Accounts, restaurants, staff, log |
| `0001_add_pin_encrypted.sql` | PINs that the admin can show |
| `0002_step2_menu_and_tables.sql`, `0003_table_floor_map.sql` | Menu, tables, floor plan |
| `0004_step3_customer_sessions.sql` | Visits, calls, orders |
| `0005_step5_payments_and_reviews.sql` | Payments, feedback |
| `0006_staff_devices.sql` | Linked phones |
| `0007_subscriptions.sql` | Plan end dates and plan payments |
| `0008_order_numbers_and_unpaid.sql` | Unique order numbers, tables closed unpaid |
| `0009_sessions_limits_order_keys.sql` | Early sign-out, shared limits, repeated orders |
| `0010_rules_and_indexes.sql` | Row level security, checks, indexes |
