import { and, asc, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { menuCategories, menuItems, menuItemVariants } from "@/db/schema";
import { requireActiveRestaurantAdmin } from "@/lib/admin-guard";
import { readJson } from "@/lib/read-json";
import { createMenuItemSchema } from "@/lib/validation";

export async function GET() {
  const auth = await requireActiveRestaurantAdmin();
  if ("errorResponse" in auth) return auth.errorResponse;

  const db = getDb();
  const [items, variants] = await Promise.all([
    db
      .select()
      .from(menuItems)
      .where(eq(menuItems.restaurantId, auth.session.restaurant.id))
      .orderBy(asc(menuItems.sortOrder), asc(menuItems.createdAt)),
    db
      .select()
      .from(menuItemVariants)
      .where(eq(menuItemVariants.restaurantId, auth.session.restaurant.id))
      .orderBy(asc(menuItemVariants.sortOrder)),
  ]);

  const variantsByItem = new Map<string, typeof variants>();
  for (const variant of variants) {
    const list = variantsByItem.get(variant.menuItemId) || [];
    list.push(variant);
    variantsByItem.set(variant.menuItemId, list);
  }

  return NextResponse.json({
    items: items.map((item) => ({
      ...item,
      variants: variantsByItem.get(item.id) || [],
    })),
  });
}

export async function POST(request: Request) {
  const auth = await requireActiveRestaurantAdmin();
  if ("errorResponse" in auth) return auth.errorResponse;

  let body: unknown;
  try {
    body = await readJson(request, 400_000);
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const parsed = createMenuItemSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid menu item payload" },
      { status: 400 },
    );
  }

  const data = parsed.data;
  const db = getDb();

  // Verify category belongs to this restaurant (multi-tenant isolation).
  const [category] = await db
    .select({ id: menuCategories.id })
    .from(menuCategories)
    .where(
      and(
        eq(menuCategories.id, data.categoryId),
        eq(menuCategories.restaurantId, auth.session.restaurant.id),
      ),
    )
    .limit(1);

  if (!category) {
    return NextResponse.json(
      { error: "Selected category does not belong to this restaurant." },
      { status: 404 },
    );
  }

  const result = await db.transaction(async (tx) => {
    const [createdItem] = await tx
      .insert(menuItems)
      .values({
        restaurantId: auth.session.restaurant.id,
        categoryId: data.categoryId,
        name: data.name,
        description: data.description,
        ingredients: data.ingredients,
        allergens: data.allergens,
        tags: data.tags,
        price: data.price.toFixed(2),
        imageUrl: data.imageUrl || null,
        isAvailable: data.isAvailable,
        defaultPrepMins: data.defaultPrepMins,
        sortOrder: data.sortOrder,
      })
      .returning();

    let createdVariants: (typeof menuItemVariants.$inferSelect)[] = [];
    if (data.variants.length > 0) {
      createdVariants = await tx
        .insert(menuItemVariants)
        .values(
          data.variants.map((variant, idx) => ({
            restaurantId: auth.session.restaurant.id,
            menuItemId: createdItem.id,
            name: variant.name,
            priceDelta: variant.priceDelta.toFixed(2),
            isAvailable: variant.isAvailable ?? true,
            sortOrder: idx,
          })),
        )
        .returning();
    }

    return { ...createdItem, variants: createdVariants };
  });

  return NextResponse.json({ item: result }, { status: 201 });
}
