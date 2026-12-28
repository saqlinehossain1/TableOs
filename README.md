# TableOS

TableOS lets restaurant guests order from their own phone. They scan the QR code on the table, choose dishes and send the order. A waiter confirms it, the kitchen cooks it, and the owner sees the sales.

টেবিলের QR কোড স্ক্যান করে অতিথি নিজের ফোন থেকে অর্ডার দেন। ওয়েটার নিশ্চিত করেন, রান্নাঘর রান্না করে, মালিক বিক্রি দেখেন। ব্যবহারবিধি বাংলায়: [docs/user-guide/bn.md](docs/user-guide/bn.md)

One installation serves many restaurants. Each has its own menu, tables, staff and plan, and none can see the others.

| Who | Where | Signs in with |
|---|---|---|
| Guest | `/m/<restaurant code>/<table code>` | Nothing, the QR code opens it |
| Waiter | `/staff` | PIN on a linked phone |
| Kitchen | `/kitchen` | PIN on a linked phone or tablet |
| Manager | `/admin` | PIN on their own linked phone |
| Owner | `/admin` | Email and password |
| Super admin (runs TableOS) | `/super-admin` | Email and password |

Every screen works in Bangla and English, in light and dark.

## Start it on your computer

You need Node.js 22 or newer and a PostgreSQL database. The automatic checks use PostgreSQL 17. For development, use a database on your own computer and not the live one: the app writes to whatever `DATABASE_URL` points at.

1. Install the packages.

   ```bash
   npm ci
   ```

2. Copy `.env.example` to `.env.local` and fill in these four. All settings are explained in [environment.md](docs/developer/environment.md).

   | Setting | What to write |
   |---|---|
   | `DATABASE_URL` | For example `postgres://postgres@127.0.0.1:5432/tableos` |
   | `AUTH_SECRET` | A long random text. `.env.example` has a command that makes one |
   | `SUPER_ADMIN_EMAIL` | The email of the first super admin |
   | `SUPER_ADMIN_PASSWORD` | At least 12 characters |

3. Create the tables, then the super admin.

   ```bash
   npm run db:migrate
   npm run db:seed
   ```

4. Start it and open <http://localhost:3000/login>.

   ```bash
   npm run dev
   ```

To have something to look at, sign in as the super admin and press **Add demo restaurant**. It is open right away, with a menu, tables, staff and a week of sales. **Sign-in details** shows how to enter it.

To try the approval step instead, `npx tsx src/db/seed-demo.ts` adds a restaurant that waits for approval. It only works with a database on your own computer.

## Commands

| Command | What it does |
|---|---|
| `npm run dev` | Development server |
| `npm run build`, then `npm start` | The version that visitors get |
| `npm test` | All tests. Those that need a database are skipped without `TEST_DATABASE_URL` |
| `npm run typecheck` | Checks the types |
| `npm run lint` | Checks the code style |
| `npm run db:migrate` | Applies new files from `src/db/migrations` |
| `npm run db:seed` | Creates or updates the super admin from `.env.local` |
| `node scripts/reset-password.mjs <email>` | Sets a new password for one account |

## Documentation

| For | Read |
|---|---|
| Restaurants | User guide in [Bangla](docs/user-guide/bn.md) ([PDF](docs/user-guide/TableOS-user-guide-bn.pdf)) and [English](docs/user-guide/en.md) ([PDF](docs/user-guide/TableOS-user-guide-en.pdf)) |
| Developers | [Developer guide](docs/developer/README.md) |
| The person who runs TableOS | [Super admin guide](docs/super-admin.md) (Bangla) |

## Built with

Next.js 15, React 19, Tailwind CSS 4, PostgreSQL with Drizzle ORM. Photo sources are in [CREDITS.md](src/assets/landing/CREDITS.md).
