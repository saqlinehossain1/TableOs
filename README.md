# TableOS

A multi-restaurant platform for QR table ordering. Guests scan a code and order from their phone, a waiter confirms the order, and the kitchen sees it on its own display.

## What it does

- **Guests:** open the menu from a table's QR code, place orders, call a waiter, request the bill or split it, and leave a review.
- **Waiters:** confirm orders, answer calls, record payments, and close tables.
- **Kitchen:** work from a separate order board and mark items unavailable.
- **Restaurant admins:** manage the menu, item variants, staff, a 2D floor plan, reviews, and sales reports.
- **Platform owner:** approve, suspend, and support restaurant accounts.

## Built with

Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS 4, PostgreSQL (Supabase) with Drizzle ORM, Zod, and Vitest.

## Run it locally

You need a current Node.js LTS release and a PostgreSQL database.

```bash
git clone https://github.com/saqlinehossain1/TableOs.git
cd TableOs
npm install
cp .env.example .env.local   # then fill in the values
npm run db:push              # create the tables
npm run db:seed              # create the platform owner account
npm run dev                  # http://localhost:3000
```

Set your own `SUPER_ADMIN_PASSWORD` in `.env.local` before seeding.

## Checks

```bash
npm test
npm run typecheck
npm run lint
```

## Project structure

```
src/
├── app/           Pages and API routes: admin, staff, kitchen, guest menu, super-admin
├── components/    Dashboards and shared UI
├── db/            Drizzle schema, migrations, and seed scripts
└── lib/           Auth, pricing, order workflow, and sales logic, with tests
```

## Author

[Md Saqline Hossain](https://github.com/saqlinehossain1)
