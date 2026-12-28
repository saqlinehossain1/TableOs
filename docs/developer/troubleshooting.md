# When something goes wrong

## Starting and building

| You see | Reason | Do this |
|---|---|---|
| `DATABASE_URL is missing` | No `.env.local`, or the line is empty | Fill it in and restart the server |
| `AUTH_SECRET must be configured with at least 16 characters` | Missing or too short | Set a longer one. Read [what changes with it](environment.md#if-you-change-auth_secret) |
| `relation "..." does not exist`, or `column ... does not exist` | A migration was not applied | `npm run db:migrate`, after a look at where `DATABASE_URL` points |
| `Set SUPER_ADMIN_PASSWORD to at least 12 characters` | The seed refuses a short password | Choose a longer one |
| `Demo data only goes into a database on this computer` | `seed-demo.ts` was pointed at another host | This is on purpose. Use a local database |
| `TEST_DATABASE_URL must be a database on this computer` | The same, for the tests | Use a local database |
| Database tests are skipped | `TEST_DATABASE_URL` is not set | See [the tests](architecture.md#tests) |
| `prepared statement ... does not exist` | A new database connection without `prepare: false` | Use `getDb()` and not a connection of your own |
| Fonts fail to load after `npm run dev` | The build folder is stale | Stop the server, delete `.next`, start again |

## Signing in

| You see | Reason | Do this |
|---|---|---|
| "The email or password is not right" | One of the two is wrong. The page does not say which | Set a new password, see below |
| "Too many tries" | 10 wrong tries from one place or 30 in all within 15 minutes | Wait. Right tries do not count |
| "This phone is not linked to a restaurant yet" | Never linked, removed in the admin, or the browser data was cleared | Link it again from Staff |
| A PIN does not work on a shared tablet | It is a manager's PIN | Managers link their own phone |
| Everyone is signed out at once | `AUTH_SECRET` changed | Sign in again |

Set a new password for an owner or super admin. It asks for the password twice without showing it:

```bash
node scripts/reset-password.mjs owner@example.com
```

It changes the database in `.env.local` and prints the host first. The person's other sessions end.

## In the restaurant

| You see | Reason | Do this |
|---|---|---|
| The guest page says the restaurant is not available | Wrong code, not approved yet, suspended or the plan ended | Look at it in `/super-admin` |
| The QR code is not valid any more | A new QR code was made, the restaurant code changed, or the table is turned off | Print the current code, or turn the table on |
| "Your table is closed" on a guest's phone | A waiter closed the table | Scan the QR code again |
| A table cannot be closed | The guest paid for food that is not served, or part of the bill is unpaid | Serve it, give the money back, or choose a reason |
| A table cannot be deleted | It has orders or reviews, and its sales would go with it | Turn it off |
| No table can be added | The plan's limit is reached. Tables that are off do not count | Turn one off, or raise the plan |
| Today's sales begin at 6 in the morning | Days are counted in UTC | [On purpose](architecture.md#money) |
| Orders arrive late on a staff screen | The Wi-Fi is weak. Screens ask every 4 to 5 seconds | Check the connection. The screen says when it is offline |

## Finding the reason

1. Search the server log for `request_failed`. See [the log line](deploy.md#when-a-request-fails). The page that a visitor sees shows no code, so match the time and the route.
2. `code` is the PostgreSQL error code when the database refused something: `23505` is a duplicate, `23514` broke a check, `42P01` is a missing table and `42703` a missing column.
3. `audit_logs` holds what the super admin did, and when.
4. Look at a visit in the database, with only reading:

   ```sql
   select s.status, s.started_at, o.order_number, o.status, o.total_amount
   from table_sessions s left join orders o on o.table_session_id = s.id
   where s.restaurant_id = '<id>' order by s.started_at desc limit 20;
   ```

## Known and not solved

React sometimes reports error 418 on admin pages when the computer is under extreme load. It never appeared under normal load in 160 tries, and the page repairs itself.
