# Settings (env)

On your computer they go into `.env.local`, which git ignores. On a host they go into its settings page. The template is [`.env.example`](../../.env.example).

| Setting | Needed | What it is for |
|---|---|---|
| `DATABASE_URL` | Always | The PostgreSQL address. With Supabase, take the **pooler** address from the project's database settings |
| `AUTH_SECRET` | Always | Signs the sessions and encrypts staff PINs and Wi-Fi passwords. At least 16 characters, better 32 or more |
| `SITE_URL` | On a live site | The public address with `https://`, for the sitemap and for shared links. Empty means the host's own address is used: `VERCEL_PROJECT_PRODUCTION_URL` on Vercel, `URL` on Netlify |
| `SUPER_ADMIN_EMAIL`, `SUPER_ADMIN_PASSWORD`, `SUPER_ADMIN_NAME` | Only for `npm run db:seed` | The super admin to create. The name is optional |
| `TEST_DATABASE_URL` | Only for the database tests | An empty database on this computer. Any other host is refused |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Not used | They are in the template for later. No code reads them |

`NODE_ENV` is set by Next.js. In production the cookies are only sent over `https`.

The scripts read `.env.local`, or `.env` when there is no `.env.local`. A value that is already set in the terminal wins.

## If you change `AUTH_SECRET`

- Everyone is signed out.
- Staff PINs keep working, but the admin can no longer show them. Give a person a new PIN to see it again.
- The guest Wi-Fi password can no longer be read. The owner has to type it again in Settings.
- The demo restaurant no longer shows its owner's password. Delete it and add a new one.

So keep a copy of it in a password manager. A database backup without its `AUTH_SECRET` comes back with these gaps.

## If you run `npm run db:seed` again

It sets the password of that super admin to the one in the file. If the super admin changed their email in the panel, write the new one in `.env.local` first. The seed looks the account up by email, so the old one would create a second super admin. Do not leave an old password in `.env.local`, or clear the three lines after the first run.

## Contact and payment numbers

They are not settings. The phone, the email and the bKash and Nagad numbers are in [`src/lib/contact.ts`](../../src/lib/contact.ts), and prices and limits are in [`src/lib/plans.ts`](../../src/lib/plans.ts).
