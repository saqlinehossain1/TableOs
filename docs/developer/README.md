# Developer guide

Start with the [README](../../README.md) to run TableOS on your computer. Then:

| Page | Read it when |
|---|---|
| [Architecture](architecture.md) | You are new here, or want to know where something lives |
| [API](api.md) | You call or change a route |
| [Database](database.md) | You need a table, or want to change one |
| [Roles and permissions](roles.md) | You decide who may see or do something |
| [Settings (env)](environment.md) | You set up a computer or a host |
| [Deploy](deploy.md) | You put a version online |
| [Backup and restore](backup.md) | Before the first real customer, and when data is lost |
| [When something goes wrong](troubleshooting.md) | Something does not work |

## Words used in the code

| Word | Meaning |
|---|---|
| Slug, restaurant code | The part of the menu address that names the restaurant, such as `spice-garden` |
| QR token | The secret part of a table's address. A new one makes the printed code useless |
| Table session, visit | One group of guests at one table, from the first scan until a waiter closes the table |
| Staff member | A person of one restaurant. The owner is one as well |
| Account | An email and password. Only owners and super admins have one |
| Device | A phone or tablet that was linked, so that a PIN works on it |
| Support View | The super admin looking at a restaurant as its owner |

## Before you change something

1. Run `npm run typecheck`, `npm run lint` and `npm test`, the last one with `TEST_DATABASE_URL` set. See [the tests](architecture.md#tests).
2. Words on a screen live in `src/lib/*-copy.ts`, each in English and Bangla. A few guest screens keep theirs at the top of the component.
3. A change to the database is a new file in `src/db/migrations` together with the same change in `src/db/schema.ts`. A test fails when they differ.
4. This repository is public. Never commit `.env.local`, customer data or a password.
