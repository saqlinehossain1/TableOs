import { asc, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { menuCategories } from "@/db/schema";
import { requireActiveRestaurantAdmin } from "@/lib/admin-guard";
import { readJson } from "@/lib/read-json";
import { createCategorySchema } from "@/lib/validation";

export async function GET() {
  const auth = await requireActiveRestaurantAdmin();
  if ("errorResponse" in auth) return auth.errorResponse;

  const db = getDb();
  const categories = await db
    .select()
    .from(menuCategories)
    .where(eq(menuCategories.restaurantId, auth.session.restaurant.id))
    .orderBy(asc(menuCategories.sortOrder), asc(menuCategories.createdAt));

  return NextResponse.json({ categories });
}

export async function POST(request: Request) {
  const auth = await requireActiveRestaurantAdmin();
  if ("errorResponse" in auth) return auth.errorResponse;

  let body: unknown;
  try {
    body = await readJson(request);
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const parsed = createCategorySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid category payload" },
      { status: 400 },
    );
  }

  const db = getDb();
  const existing = await db
    .select({ id: menuCategories.id })
    .from(menuCategories)
    .where(eq(menuCategories.restaurantId, auth.session.restaurant.id));

  const [category] = await db
    .insert(menuCategories)
    .values({
      restaurantId: auth.session.restaurant.id,
      name: parsed.data.name,
      sortOrder: parsed.data.sortOrder ?? existing.length,
      isActive: true,
    })
    .returning();

  return NextResponse.json({ category }, { status: 201 });
}
