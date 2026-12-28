# API

All routes are under `/api` on the same address as the site. They are made for the app's own screens. There are no API keys, and other sites cannot call them from a browser.

## Common rules

- Bodies and answers are JSON. A body may be 100 KB. Routes that take a picture allow more.
- The session cookie `tableos_session` says who is asking. Guests send the restaurant code, the table code and their session token instead.
- An error looks like `{ "error": "text" }`. Some add a field, named below. The screens translate the texts, so a new text needs a look at the `*-copy.ts` files.
- Input rules are the zod schemas in [`validation.ts`](../../src/lib/validation.ts).

| Status | Meaning |
|---|---|
| 400 | The body is not JSON, too large or not accepted |
| 401 | Not signed in |
| 403 | Signed in, but this role may not, or the restaurant is not active |
| 404 | Not there, or it belongs to another restaurant |
| 409 | It clashes with what is there now, such as a used code or an order that moved on |
| 429 | Too many tries. The text holds the seconds to wait |

## Signing in

| Route | Body | Answer |
|---|---|---|
| `POST /auth/register` | `restaurantName, slug, phone, address, ownerName, email, password, plan` | 201 `{ ok, redirectTo, restaurantSlug }`. 409 when the email or code is taken |
| `POST /auth/login` | `email, password` | `{ ok, redirectTo }`. 401 for a wrong pair |
| `POST /auth/staff-device` | `code` from the link QR | `{ ok, redirectTo }` and the device cookie. 410 when the code is used or old |
| `POST /auth/staff-login` | `pin` | `{ ok, redirectTo, staffName, role }`. 409 when the phone is not linked |
| `POST /auth/logout` | none | Ends the session |
| `POST /auth/exit-support-view` | none | `{ redirectTo }`. 400 outside of Support View |

## Guest

Every body also has `slug`, `qrToken` and `sessionToken`. All three must match. After the table was closed the answer is 409 with `sessionClosed: true`, except for feedback, which still works.

| Route | Body | Answer |
|---|---|---|
| `GET /guest/session?slug&qrToken&sessionToken` | | `{ session, orders, waiterCalls, itemAvailability, wifi, bill, payments, reviewSubmitted, googleReviewUrl }` |
| `POST /guest/orders` | `items: [{ menuItemId, variantId?, quantity, specialInstructions? }], notes?, requestId?` | 201 `{ order }`. 409 when a dish is sold out |
| `POST /guest/waiter-call` | `callType: GENERAL, WATER, BILL or HELP`, `note?` | 201 `{ call, cooldownSeconds }` |
| `POST /guest/payment` | `method, amountOverride?, gatewayRef?, payerLabel?` | 201 `{ payment, bill, sessionStatus }` |
| `POST /guest/review` | `rating` 1 to 5, `comment?, customerName?, customerPhone?` | 201 `{ reviewSubmitted, rating, googleReviewUrl }`. One for each visit, after an order |

- `requestId` makes sending an order safe to repeat. The same id gives the same order back with 200.
- `method` is `PHYSICAL_CASH`, `PHYSICAL_CARD`, `ONLINE_MFS` or `ONLINE_CARD`. The last two need a `gatewayRef` of 4 characters or more. Nothing is charged: a waiter confirms the money.
- Without `amountOverride` the request is for everything that is left.
- At most 3 orders of a visit may wait for confirmation at once.

## Waiter

For owner, manager and waiter.

| Route | Body | Answer |
|---|---|---|
| `GET /staff/board` | | Everything on the waiter screen, see `WaiterBoardData` in `staff-board-data.ts` |
| `PATCH /staff/orders/[id]` | `status, estimatedPrepMins?` | `{ order }`. Also for the kitchen, each role with [its own steps](roles.md) |
| `PATCH /staff/waiter-calls/[id]` | `status: ACKNOWLEDGED or RESOLVED` | `{ call }` |
| `PATCH /staff/payments/[id]` | `status: PAID or CANCELLED, closeSession?, unpaidReason?` | `{ payment }` |
| `POST /staff/sessions/[id]/payment` | `method` | 201 `{ payment }`. Records everything that is left as paid |
| `POST /staff/sessions/[id]/refund` | `method` | 201 `{ payment }`. Records the money to give back |
| `POST /staff/sessions/[id]/close` | `unpaidReason?` | `{ session }` |

`method` is here only `PHYSICAL_CASH`, `PHYSICAL_CARD` or `ONLINE_MFS`. Closing gives 409 with `unpaid` when part of the bill is open and no reason came along (`GUEST_LEFT`, `FREE` or `OTHER`). It gives 409 with `refundDue` when the guest still has to get money back.

## Kitchen

For owner, manager and kitchen.

| Route | Body | Answer |
|---|---|---|
| `GET /kitchen/board` | | See `KitchenBoardData` in `staff-board-data.ts` |
| `PATCH /kitchen/menu-items/[id]` | `isAvailable` | `{ item }` |

## Admin

For owner and manager, unless it says owner.

| Route | Body | Answer |
|---|---|---|
| `GET, POST /admin/categories` | `name, sortOrder?` | `{ category }` |
| `PATCH, DELETE /admin/categories/[id]` | `name?, sortOrder?, isActive?` | `{ category }`. Deleting takes its dishes along |
| `GET, POST /admin/menu-items` | `categoryId, name, price, description?, ingredients?, allergens?, tags?, imageUrl?, isAvailable?, defaultPrepMins?, sortOrder?, variants?` | `{ item }` |
| `PATCH, DELETE /admin/menu-items/[id]` | The same, all optional. `variants` replaces the whole list | `{ item }` |
| `GET, POST /admin/tables` | `tableLabel, capacity?, posX?, posY?, tableType?, shape?, isReserved?` | `{ table }`. 403 at the plan's limit |
| `PATCH /admin/tables/[id]` | The same, and `isActive?, regenerateQr?` | `{ table }`. 409 when guests with orders sit there and it is turned off |
| `DELETE /admin/tables/[id]` | Owner | 409 when it has orders or reviews |
| `PATCH /admin/floor-layout` | The whole room: `floorShape, snapToGrid, landmarks, partitions` | `{ floorLayout }` |
| `GET, PATCH /admin/restaurant` | Name, contact, colour, logo, Wi-Fi, VAT, Google link. `slug` only for the owner | `{ restaurant }` |
| `GET, POST /admin/staff` | `name, role, pin` | `{ staff }`. 409 when the PIN is taken |
| `PATCH /admin/staff/[id]` | `pin?, isActive?` | `{ staff }` |
| `GET, POST /admin/staff-devices` | `staffId`, or `null` for a shared tablet | 201 `{ code }`, valid once for 15 minutes |
| `DELETE /admin/staff-devices/[id]` | | `{ ok }`. The phone is signed out |
| `GET /admin/sales?period=day, month or all&value=2026-12-28` | | `{ report }`, see `RestaurantSalesReport`. A month is `2026-12` |

A new category, dish, table or person answers with 201.

## Account

| Route | Who | Body | Answer |
|---|---|---|---|
| `POST /account/subscription-payment` | Owner | `plan: BASIC or PRO, method: BKASH or NAGAD, trxId, senderPhone` | 201 `{ payment }`. 409 when the TrxID was used, 422 when Basic is too small |
| `PATCH /account/credentials` | Owner, super admin | `currentPassword, email?, newPassword?` | `{ email }`. 422 when the current password is wrong, 409 when the email is taken |

The payment route also works when the plan ran out or the restaurant waits for approval, but not when TableOS suspended or declined it. Sending again replaces the one that is still waiting. The credentials route refuses staff with a PIN and Support View. A new password needs 8 characters, or 12 for the super admin, and at most 72 bytes. It signs out every other device.

## Super admin

| Route | Body | Answer |
|---|---|---|
| `GET /super-admin/restaurants` | | `{ restaurants }` |
| `PATCH /super-admin/restaurants/[id]` | `subscriptionStatus?, subscriptionPlan?, maxTables?, planEndsAt?` | `{ restaurant }`. The first approval starts a 14-day trial |
| `POST /super-admin/payments/[id]` | `found: true or false` | `{ ok }`. `true` adds one month |
| `POST /super-admin/support-view` | `restaurantId` | `{ redirectTo }`. 409 unless the restaurant is active |
| `GET, POST, DELETE /super-admin/demo` | none | Reads, adds or deletes the demo restaurant |

## Photos

`GET /photos/dish/[id]` and `GET /photos/logo/[id]` need no sign-in, because guests see these pictures. Uploaded photos are stored as text in the database, and these routes turn them back into files.

## How often someone may try

| What | Limit | Counted |
|---|---|---|
| Sign in with email | 10 wrong tries per email and address, 30 per email, in 15 minutes | Database |
| PIN | 5 wrong tries per phone in 10 minutes | Database |
| Linking a phone | 20 per address in 10 minutes | Database |
| Signing up | 10 per address in 15 minutes | Database |
| Changing email or password | 10 wrong tries per account in 15 minutes | Database |
| Guest order | 5 per visit and address in 3 minutes | Memory |
| Guest payment request | 8 per visit and address in 2 minutes | Memory |
| Calling a waiter | 1 per visit in 45 seconds, 10 per address in 10 minutes | Memory |
| Feedback | 3 per visit and address in 10 minutes | Memory |
| Sending a plan payment | 10 per restaurant in 10 minutes | Memory |
