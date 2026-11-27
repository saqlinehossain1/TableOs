import { asc, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { restaurantTables } from "@/db/schema";
import { requireActiveRestaurantAdmin } from "@/lib/admin-guard";
import { generateTableQrToken } from "@/lib/tokens";
import { createTableSchema } from "@/lib/validation";

export async function GET() {
  const auth = await requireActiveRestaurantAdmin();
  if ("errorResponse" in auth) return auth.errorResponse;

  const db = getDb();
  const tables = await db
    .select()
    .from(restaurantTables)
    .where(eq(restaurantTables.restaurantId, auth.session.restaurant.id))
    .orderBy(asc(restaurantTables.createdAt));

  return NextResponse.json({
    tables,
    maxTables: auth.session.restaurant.maxTables,
    restaurantSlug: auth.session.restaurant.slug,
  });
}

export async function POST(request: Request) {
  const auth = await requireActiveRestaurantAdmin();
  if ("errorResponse" in auth) return auth.errorResponse;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const parsed = createTableSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid table payload" },
      { status: 400 },
    );
  }

  const db = getDb();
  const existing = await db
    .select({ id: restaurantTables.id })
    .from(restaurantTables)
    .where(eq(restaurantTables.restaurantId, auth.session.restaurant.id));

  if (existing.length >= auth.session.restaurant.maxTables) {
    return NextResponse.json(
      {
        error: `Plan limit reached (${auth.session.restaurant.maxTables} tables). Ask Super Admin to upgrade your plan.`,
      },
      { status: 403 },
    );
  }

  // Place new tables on a staggered grid when coordinates are not provided.
  const index = existing.length;
  const defaultX = 12 + (index % 4) * 22;
  const defaultY = 16 + Math.floor(index / 4) * 26;

  const [table] = await db
    .insert(restaurantTables)
    .values({
      restaurantId: auth.session.restaurant.id,
      tableLabel: parsed.data.tableLabel,
      capacity: parsed.data.capacity,
      posX: parsed.data.posX ?? Math.min(88, defaultX),
      posY: parsed.data.posY ?? Math.min(84, defaultY),
      tableType: parsed.data.tableType,
      shape: parsed.data.shape,
      isReserved: parsed.data.isReserved,
      qrToken: generateTableQrToken(),
      isActive: true,
    })
    .returning();

  return NextResponse.json({ table }, { status: 201 });
}
