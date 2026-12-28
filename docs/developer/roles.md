# Roles and permissions

## Who is who

| Role | How they sign in | Lands on |
|---|---|---|
| Super admin | Email and password | `/super-admin` |
| Owner | Email and password | `/admin` |
| Manager | PIN on their own linked phone | `/admin` |
| Waiter | PIN on a linked phone or shared tablet | `/staff` |
| Kitchen | PIN on a linked phone or shared tablet | `/kitchen` |
| Guest | QR code, no account | `/m/...` |

A shared tablet never accepts a manager's PIN, because it stands in the open.

## What each role may do

| | Guest | Kitchen | Waiter | Manager | Owner |
|---|---|---|---|---|---|
| Order, call a waiter, ask to pay, leave feedback | Own table | | | | |
| See and cook orders | | Yes | | Yes | Yes |
| Mark a dish sold out | | Yes | | Yes | Yes |
| Confirm and serve orders | | | Yes | Yes | Yes |
| Cancel an order that is not ready | | Yes | Yes | Yes | Yes |
| Take payments, give money back, close a table | | | Yes | Yes | Yes |
| Menu, tables, floor plan, sales, reviews, settings | | | | Yes | Yes |
| Delete a table | | | | | Yes |
| Change the restaurant code | | | | | Yes |
| Add or change waiters and kitchen staff, and see their PINs | | | | Yes | Yes |
| Add or change managers, and see their PINs | | | | | Yes |
| Link and remove phones | | | | Yes | Yes |
| Pay for the TableOS plan | | | | | Yes |
| Change their own email and password | | | | | Yes |

The super admin works only in `/super-admin`, and changes their own email and password there too. To look inside a restaurant they open **Support View**, which makes them the owner of that restaurant until they leave. Each start and end is written to `audit_logs`.

## Where it is checked

```mermaid
flowchart TD
  A[Request] --> B{Session valid in the database?}
  B -- no --> X[401, or the sign-in page]
  B -- yes --> C{Right role?}
  C -- no --> Y[403]
  C -- yes --> D{Restaurant active and plan running?}
  D -- no --> Y
  D -- yes --> E[Query always filters by the restaurant of the session]
  E --> F{Found?}
  F -- no --> Z[404]
  F -- yes --> G[Done]
```

- `requireActiveRestaurantAdmin` (owner, manager) and `requireActiveRestaurantStaff([...])` do the first three steps. A few older routes check the same by hand.
- The restaurant id **always** comes from the session and never from the request. Something from another restaurant is therefore simply not found.
- `order-workflow.ts` holds which role may set which order status.
- `mayManagePerson` in `owner-only.ts` keeps managers away from owners and other managers.
- `lib/__tests__/access.db.test.ts` tests these rules. Add your new route there.

A second layer sits in the database: row level security is on for every table without any policy. The public roles of Supabase see nothing, even if someone grants them a table by mistake. The app itself connects as the owner of the tables, so this does not replace the checks above.

## When someone loses access

| What happened | When it takes effect |
|---|---|
| Access turned off, PIN changed, phone removed | On their next request |
| Password changed | Every other session of that account ends on its next request |
| Restaurant suspended or plan over | On the next request. Guests, staff and admin are all closed out |
