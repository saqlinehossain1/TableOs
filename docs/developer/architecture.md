# Architecture

TableOS is one Next.js app and one PostgreSQL database. Pages read the database directly on the server. Changes go through the routes in `src/app/api`. There is no separate backend, no queue and no websocket: screens that must stay fresh ask again every few seconds.

```mermaid
flowchart LR
  G[Guest phone] --> N
  W[Waiter and kitchen] --> N
  O[Owner and manager] --> N
  S[Super admin] --> N
  subgraph N[Next.js app]
    M[middleware] --> P[Pages]
    R[API routes]
    P --> L[src/lib]
    R --> L
  end
  L --> D[(PostgreSQL)]
```

## Versions

| Part | Version |
|---|---|
| Next.js | 15.5 |
| React | 19 |
| TypeScript | 5.9 |
| Tailwind CSS | 4 |
| Drizzle ORM, postgres.js | 0.45, 3.4 |
| jose (sessions), bcryptjs (passwords) | 6, 3 |
| zod (input checks) | 3 |
| vitest | 3 |

The exact versions are in `package-lock.json`.

## Where things are

```text
src/
  middleware.ts        Sends visitors without a session to the right sign-in page
  instrumentation.ts   Writes one log line for each request that broke
  app/                 Pages and their styles
    admin/  staff/  kitchen/  super-admin/   The four work areas
    m/[slug]/[qrToken]/                      The guest page behind a QR code
    login/  register/  staff-login/  link-phone/
    pending-approval/  suspended/            Shown when a restaurant is not active
    api/                                     All routes, see api.md
  components/          The screens and their parts
    ui/                Shared buttons, sheets, notices and the staff header
    guest-games/       Games for guests who are waiting
  lib/                 Rules, with no screen in them
    __tests__/         The tests
    *-copy.ts          The words on the screens, in English and Bangla
  db/
    schema.ts          The tables, as the code sees them
    migrations/        The tables, as the database gets them
    migrate.ts  seed.ts  seed-demo.ts
scripts/reset-password.mjs
```

Files in `src/lib` that hold the important rules:

| File | Rule |
|---|---|
| `auth.ts`, `jwt.ts` | Who is signed in, and when a session ends |
| `admin-guard.ts`, `staff-guard.ts`, `owner-only.ts` | Who may do what |
| `plans.ts`, `subscription.ts` | Prices, table limits, end dates |
| `order-workflow.ts` | Which step follows which, and for which job |
| `order-pricing.ts`, `guest-experience.ts` | Totals, VAT, what is left to pay |
| `table-session.ts` | Opening, locking and closing a table |
| `shared-limit.ts`, `rate-limit.ts` | How often someone may try |
| `demo-restaurant.ts`, `demo-content.ts` | The demo restaurant that the super admin can add and delete |

## From scan to closed table

```mermaid
sequenceDiagram
  participant G as Guest
  participant A as TableOS
  participant W as Waiter
  participant K as Kitchen
  G->>A: Scans the QR code
  A->>A: Opens a table session, or joins the open one
  G->>A: Sends the order
  Note over A: The server sets every price and the VAT
  A-->>W: New order (within 5 s)
  W->>A: Send to kitchen, with a cooking time
  Note over A: Guest Wi-Fi is now unlocked
  A-->>K: New ticket (within 4 s)
  K->>A: Start cooking, then Food is ready
  A-->>W: Ready to serve
  W->>A: Mark served
  G->>A: Asks to pay
  A-->>W: Payment
  W->>A: Paid, close table
  G->>A: Leaves feedback
```

An order moves only along these lines. Every other step gets a 409.

```mermaid
stateDiagram-v2
  [*] --> PENDING_CONFIRMATION
  PENDING_CONFIRMATION --> CONFIRMED
  PENDING_CONFIRMATION --> CANCELLED
  CONFIRMED --> PREPARING
  CONFIRMED --> CANCELLED
  PREPARING --> READY
  PREPARING --> CANCELLED
  READY --> SERVED
  SERVED --> [*]
  CANCELLED --> [*]
```

## Table sessions

- The printed code opens the plain address. The page then adds the id of the visit to the address, so a refresh stays in the same visit and a new scan can start a new one.
- A table has at most one open session. The database enforces it.
- Status: `OPEN_UNVERIFIED`, then `CONFIRMED_ACTIVE` once staff confirm an order, `PAYMENT_REQUESTED` once a guest asks to pay, and `CLOSED`.
- Everything that changes the orders or money of a table first locks its session row (`lockTableSession`). Two people can therefore never act on the same bill at once.
- Closing a table marks ready food as served, cancels unfinished orders and open payment requests, and answers open calls. If ৳1 or more is unpaid, the waiter must give a reason, and the amount is kept in `unpaid_closings` with the waiter's name. If the guest has paid for food that was not served, the table cannot be closed.

## Money

- The phone sends dish ids and numbers, never prices. `api/guest/orders` reads the price from the database.
- VAT is worked out per order, rounded to two decimals and stored with it. A later change of the VAT does not touch old orders.
- An order keeps a copy of each dish name and price.
- A refund is a paid payment below zero, so totals stay right by adding up.
- Sales count only payments with status `PAID`. A day in the sales report runs in UTC, so it starts at 6 in the morning in Bangladesh. The owner chose to keep it this way.
- TableOS does not move money. bKash, Nagad and card payments happen outside of it, and people confirm them.

## Sessions

- One cookie, `tableos_session`, `httpOnly` and `sameSite=lax`. An account stays signed in for 7 days and a PIN for 12 hours.
- The cookie is checked against the database on every request. A session ends at once when the password or PIN changes, access is turned off, the phone is removed or the person signs out.
- A second cookie, `tableos_device`, marks a linked phone. It does not sign anyone in, it only lets a PIN work there.
- `middleware.ts` only sends people to the right page. The real check is in every page and route.

## Plans

`TRIAL`, `BASIC` and `PRO` are in `plans.ts`. Everything keeps working for 3 days after the end date. After that `effectiveStatus` treats the restaurant as suspended. It is worked out on every read, so there is no nightly job, and a confirmed payment opens it again at once.

```mermaid
stateDiagram-v2
  [*] --> PENDING_APPROVAL: signs up
  PENDING_APPROVAL --> ACTIVE: approved, or payment confirmed
  PENDING_APPROVAL --> REJECTED: declined
  REJECTED --> ACTIVE: approved later
  ACTIVE --> SUSPENDED: suspended by hand
  SUSPENDED --> ACTIVE: turned on by hand
```

## How fresh the screens are

| Screen | Asks again every |
|---|---|
| Waiter | 5 seconds |
| Kitchen | 4 seconds |
| Guest | 5 seconds with a running order, otherwise 12 |

They also ask when the phone wakes up. Staff see a notice after two failed tries.

## Tests

```bash
TEST_DATABASE_URL=postgres://postgres@127.0.0.1:5432/tableos_test npm test
```

Use an empty database on your own computer that has been migrated. In PowerShell, set `$env:TEST_DATABASE_URL` first. Files ending in `.db.test.ts` need it and are skipped without it. They cover access between restaurants, two people acting at once, money and the migrations.
