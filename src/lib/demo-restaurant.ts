import { createHmac, randomBytes, randomInt } from "crypto";
import { and, asc, eq, ne, sql } from "drizzle-orm";
import type { AnyPgColumn } from "drizzle-orm/pg-core";
import { getDb } from "@/db";
import {
  accounts,
  auditLogs,
  menuCategories,
  menuItems,
  menuItemVariants,
  orderItems,
  orders,
  payments,
  restaurants,
  restaurantTables,
  reviews,
  staffMembers,
  tableSessions,
} from "@/db/schema";
import { hashSecret, verifySecret } from "@/lib/auth";
import { decryptText, encryptText } from "@/lib/crypto";
import {
  DEMO_MENU,
  DEMO_OWNER,
  DEMO_PROFILE,
  DEMO_STAFF,
  DEMO_TABLES,
  DEMO_VISITS,
} from "@/lib/demo-content";
import { generateSessionToken, generateTableQrToken } from "@/lib/tokens";

const DEMO_ADDED = "DEMO_ADDED";
const DEMO_DELETED = "DEMO_DELETED";
const HOUR = 60 * 60 * 1000;

export type DemoDetails = {
  id: string;
  name: string;
  slug: string;
  ownerEmail: string;
  /** Null once the owner's password was changed. */
  ownerPassword: string | null;
  staff: { name: string; role: string; pin: string | null }[];
  /** The menu of the first table, as its QR code opens it. */
  menuPath: string | null;
};

type Tx = Parameters<Parameters<ReturnType<typeof getDb>["transaction"]>[0]>[0];

/**
 * A restaurant is a demo only when the log says that the button made it. Its
 * name, code and email can be edited, so they must never decide a deletion.
 */
export const isDemo = (restaurantId: AnyPgColumn) => sql<boolean>`exists (
  select 1 from ${auditLogs}
  where ${auditLogs.targetRestaurantId} = ${restaurantId}
    and ${auditLogs.action} = ${DEMO_ADDED}
)`;

/** One press at a time, also when two servers get one each. */
const lockDemo = (tx: Tx) =>
  tx.execute(sql`select pg_advisory_xact_lock(hashtext('tableos-demo'))`);

const findDemo = async (db: Tx | ReturnType<typeof getDb>) => {
  const [demo] = await db
    .select({
      id: restaurants.id,
      name: restaurants.name,
      slug: restaurants.slug,
      ownerAccountId: restaurants.ownerAccountId,
    })
    .from(restaurants)
    .where(isDemo(restaurants.id))
    .limit(1);
  return demo;
};

/** Worked out from the server's secret, so it can be shown again but is stored nowhere. */
const firstPassword = (accountId: string) =>
  createHmac("sha256", process.env.AUTH_SECRET ?? "")
    .update(`demo-owner:${accountId}`)
    .digest("base64url")
    .replace(/[^a-zA-Z0-9]/g, "")
    .slice(0, 14);

export async function readDemo(): Promise<DemoDetails | null> {
  const db = getDb();
  const demo = await findDemo(db);
  if (!demo) return null;
  const [[owner], staff, [table]] = await Promise.all([
    db
      .select({ email: accounts.email, passwordHash: accounts.passwordHash })
      .from(accounts)
      .where(eq(accounts.id, demo.ownerAccountId)),
    db
      .select({
        name: staffMembers.name,
        role: staffMembers.role,
        pinEncrypted: staffMembers.pinEncrypted,
      })
      .from(staffMembers)
      .where(
        and(
          eq(staffMembers.restaurantId, demo.id),
          eq(staffMembers.isActive, true),
          ne(staffMembers.role, "OWNER"),
        ),
      )
      .orderBy(asc(staffMembers.role), asc(staffMembers.name)),
    db
      .select({ qrToken: restaurantTables.qrToken })
      .from(restaurantTables)
      .where(
        and(eq(restaurantTables.restaurantId, demo.id), eq(restaurantTables.isActive, true)),
      )
      .orderBy(asc(restaurantTables.tableLabel))
      .limit(1),
  ]);
  const password = firstPassword(demo.ownerAccountId);
  return {
    id: demo.id,
    name: demo.name,
    slug: demo.slug,
    ownerEmail: owner.email,
    ownerPassword: (await verifySecret(password, owner.passwordHash)) ? password : null,
    staff: staff.map(({ name, role, pinEncrypted }) => ({
      name,
      role,
      pin: pinEncrypted && decryptText(pinEncrypted),
    })),
    menuPath: table ? `/m/${demo.slug}/${table.qrToken}` : null,
  };
}

/** Returns false when there already is a demo restaurant. */
export async function addDemo(actorAccountId: string): Promise<boolean> {
  const pins = new Set<string>();
  while (pins.size < DEMO_STAFF.length) {
    pins.add(String(randomInt(10_000)).padStart(4, "0"));
  }
  const staff = await Promise.all(
    [...pins].map(async (pin, index) => ({
      ...DEMO_STAFF[index],
      pinHash: await hashSecret(pin),
      pinEncrypted: encryptText(pin),
    })),
  );
  const accountId = crypto.randomUUID();
  const passwordHash = await hashSecret(firstPassword(accountId));
  const tag = randomBytes(3).toString("hex");

  return getDb().transaction(async (tx) => {
    await lockDemo(tx);
    if (await findDemo(tx)) return false;

    await tx.insert(accounts).values({
      id: accountId,
      // .example can never be a real address.
      email: `owner-${tag}@demo.example`,
      passwordHash,
      fullName: DEMO_OWNER,
    });
    const { wifiPassword, vatPercent, ...profile } = DEMO_PROFILE;
    const [{ id: restaurantId }] = await tx
      .insert(restaurants)
      .values({
        ...profile,
        slug: `demo-${tag}`,
        ownerAccountId: accountId,
        wifiPasswordEnc: encryptText(wifiPassword),
        vatPercent: vatPercent.toFixed(2),
        subscriptionPlan: "BASIC",
        subscriptionStatus: "ACTIVE",
        maxTables: 25,
      })
      .returning({ id: restaurants.id });
    const team = await tx
      .insert(staffMembers)
      .values([
        { restaurantId, accountId, name: DEMO_OWNER, role: "OWNER" as const },
        ...staff.map((member) => ({ restaurantId, ...member })),
      ])
      .returning({ id: staffMembers.id, role: staffMembers.role });
    const tables = await tx
      .insert(restaurantTables)
      .values(
        DEMO_TABLES.map((table) => ({
          restaurantId,
          qrToken: generateTableQrToken(),
          ...table,
        })),
      )
      .returning({ id: restaurantTables.id });

    const dishes = await addMenu(tx, restaurantId);
    await addVisits(tx, {
      restaurantId,
      dishes,
      tableIds: tables.map((table) => table.id),
      waiterId: team.find((member) => member.role === "WAITER")!.id,
    });
    await tx.insert(auditLogs).values({
      actorAccountId,
      targetRestaurantId: restaurantId,
      action: DEMO_ADDED,
    });
    return true;
  });
}

type Dishes = Map<string, { id: string; price: number; size: string | null }>;

async function addMenu(tx: Tx, restaurantId: string): Promise<Dishes> {
  const categories = await tx
    .insert(menuCategories)
    .values(
      DEMO_MENU.map(({ category }, sortOrder) => ({ restaurantId, name: category, sortOrder })),
    )
    .returning({ id: menuCategories.id });
  const flat = DEMO_MENU.flatMap(({ dishes }, index) =>
    dishes.map((dish) => ({ dish, categoryId: categories[index].id })),
  );
  const items = await tx
    .insert(menuItems)
    .values(
      flat.map(({ dish, categoryId }, sortOrder) => ({
        restaurantId,
        categoryId,
        sortOrder,
        name: dish.name,
        description: dish.description,
        ingredients: dish.ingredients,
        allergens: dish.allergens ?? "",
        tags: dish.tags ?? "",
        price: dish.price.toFixed(2),
        defaultPrepMins: dish.mins,
        isAvailable: !dish.soldOut,
      })),
    )
    .returning({ id: menuItems.id });
  await tx.insert(menuItemVariants).values(
    flat.flatMap(({ dish }, index) =>
      (dish.sizes ?? []).map(([name, extra], sortOrder) => ({
        restaurantId,
        menuItemId: items[index].id,
        name,
        priceDelta: extra.toFixed(2),
        sortOrder,
      })),
    ),
  );
  return new Map(
    flat.map(({ dish }, index) => [
      dish.name,
      { id: items[index].id, price: dish.price, size: dish.sizes?.[0][0] ?? null },
    ]),
  );
}

async function addVisits(
  tx: Tx,
  { restaurantId, dishes, tableIds, waiterId }: {
    restaurantId: string;
    dishes: Dishes;
    tableIds: string[];
    waiterId: string;
  },
) {
  const now = Date.now();
  const visits = DEMO_VISITS.map((visit, index) => {
    const lines = visit.dishes.map(([name, quantity]) => {
      const dish = dishes.get(name)!;
      return { ...dish, name, quantity };
    });
    const subtotal = lines.reduce((sum, line) => sum + line.price * line.quantity, 0);
    const tax = Math.round(subtotal * DEMO_PROFILE.vatPercent) / 100;
    const paidAt = new Date(now - visit.hoursAgo * HOUR);
    return {
      lines,
      subtotal,
      tax,
      paidAt,
      startedAt: new Date(paidAt.getTime() - HOUR),
      method: visit.method,
      review: visit.review,
      orderNumber: index + 1,
      sessionId: crypto.randomUUID(),
      orderId: crypto.randomUUID(),
      place: { restaurantId, tableId: tableIds[visit.table] },
    };
  });

  await tx.insert(tableSessions).values(
    visits.map((visit) => ({
      ...visit.place,
      id: visit.sessionId,
      sessionToken: generateSessionToken(),
      status: "CLOSED",
      confirmedByStaffId: waiterId,
      startedAt: visit.startedAt,
      closedAt: visit.paidAt,
    })),
  );
  await tx.insert(orders).values(
    visits.map((visit) => ({
      ...visit.place,
      id: visit.orderId,
      tableSessionId: visit.sessionId,
      orderNumber: visit.orderNumber,
      status: "SERVED",
      estimatedPrepMins: 20,
      confirmedByStaffId: waiterId,
      confirmedAt: visit.startedAt,
      readyAt: new Date(visit.startedAt.getTime() + HOUR / 3),
      subtotal: visit.subtotal.toFixed(2),
      taxAmount: visit.tax.toFixed(2),
      totalAmount: (visit.subtotal + visit.tax).toFixed(2),
      createdAt: visit.startedAt,
    })),
  );
  await tx.insert(orderItems).values(
    visits.flatMap((visit) =>
      visit.lines.map((line) => ({
        orderId: visit.orderId,
        menuItemId: line.id,
        nameSnapshot: line.name,
        variantNameSnapshot: line.size,
        unitPriceSnapshot: line.price.toFixed(2),
        quantity: line.quantity,
      })),
    ),
  );
  await tx.insert(payments).values(
    visits.map((visit) => ({
      ...visit.place,
      tableSessionId: visit.sessionId,
      method: visit.method,
      status: "PAID",
      amount: (visit.subtotal + visit.tax).toFixed(2),
      gatewayRef: visit.method === "ONLINE_MFS" ? `DEMO${1000 + visit.orderNumber}` : null,
      confirmedByStaffId: waiterId,
      paidAt: visit.paidAt,
      createdAt: visit.paidAt,
    })),
  );
  await tx.insert(reviews).values(
    visits.flatMap((visit) =>
      visit.review
        ? [
            {
              ...visit.place,
              tableSessionId: visit.sessionId,
              rating: visit.review[0],
              comment: visit.review[1],
              customerName: visit.review[2] ?? null,
              createdAt: visit.paidAt,
            },
          ]
        : [],
    ),
  );
}

/** Deletes the demo with everything in it. Returns false when there is none. */
export async function deleteDemo(actorAccountId: string): Promise<boolean> {
  return getDb().transaction(async (tx) => {
    await lockDemo(tx);
    const demo = await findDemo(tx);
    if (!demo) return false;
    // Everything that belongs to a restaurant goes with it.
    await tx.delete(restaurants).where(eq(restaurants.id, demo.id));
    await tx.delete(accounts).where(
      and(
        eq(accounts.id, demo.ownerAccountId),
        eq(accounts.globalRole, "USER"),
        // Not when the same person got another restaurant or job meanwhile.
        sql`not exists (select 1 from ${restaurants} where ${restaurants.ownerAccountId} = ${demo.ownerAccountId})`,
        sql`not exists (select 1 from ${staffMembers} where ${staffMembers.accountId} = ${demo.ownerAccountId})`,
      ),
    );
    await tx.insert(auditLogs).values({ actorAccountId, action: DEMO_DELETED });
    return true;
  });
}
