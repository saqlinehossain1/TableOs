import { and, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { menuCategories, menuItems, menuItemVariants } from "@/db/schema";
import { requireActiveRestaurantAdmin } from "@/lib/admin-guard";
import { readJson } from "@/lib/read-json";
import { isUuid } from "@/lib/utils";
import { updateMenuItemSchema } from "@/lib/validation";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireActiveRestaurantAdmin();
  if ("errorResponse" in auth) return auth.errorResponse;

  const { id } = await context.params;
  if (!isUuid(id)) {
    return NextResponse.json({ error: "Menu item not found" }, { status: 404 });
  }
  let body: unknown;
  try {
    body = await readJson(request, 400_000);
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const parsed = updateMenuItemSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid input" },
      { status: 400 },
    );
  }

  const data = parsed.data;
  const db = getDb();

  if (data.categoryId) {
    const [cat] = await db
      .select({ id: menuCategories.id })
      .from(menuCategories)
      .where(
        and(
          eq(menuCategories.id, data.categoryId),
          eq(menuCategories.restaurantId, auth.session.restaurant.id),
        ),
      )
      .limit(1);
    if (!cat) {
      return NextResponse.json({ error: "Category not found" }, { status: 404 });
    }
  }

  const updatedResult = await db.transaction(async (tx) => {
    const [updatedItem] = await tx
      .update(menuItems)
      .set({
        ...(data.categoryId !== undefined ? { categoryId: data.categoryId } : {}),
        ...(data.name !== undefined ? { name: data.name } : {}),
        ...(data.description !== undefined
          ? { description: data.description }
          : {}),
        ...(data.ingredients !== undefined
          ? { ingredients: data.ingredients }
          : {}),
        ...(data.allergens !== undefined ? { allergens: data.allergens } : {}),
        ...(data.tags !== undefined ? { tags: data.tags } : {}),
        ...(data.price !== undefined ? { price: data.price.toFixed(2) } : {}),
        ...(data.imageUrl !== undefined
          ? { imageUrl: data.imageUrl || null }
          : {}),
        ...(data.isAvailable !== undefined
          ? { isAvailable: data.isAvailable }
          : {}),
        ...(data.defaultPrepMins !== undefined
          ? { defaultPrepMins: data.defaultPrepMins }
          : {}),
        ...(data.sortOrder !== undefined ? { sortOrder: data.sortOrder } : {}),
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(menuItems.id, id),
          eq(menuItems.restaurantId, auth.session.restaurant.id),
        ),
      )
      .returning();

    if (!updatedItem) {
      return null;
    }

    if (data.variants !== undefined) {
      await tx
        .delete(menuItemVariants)
        .where(
          and(
            eq(menuItemVariants.menuItemId, id),
            eq(menuItemVariants.restaurantId, auth.session.restaurant.id),
          ),
        );

      if (data.variants.length > 0) {
        await tx.insert(menuItemVariants).values(
          data.variants.map((variant, idx) => ({
            restaurantId: auth.session.restaurant.id,
            menuItemId: id,
            name: variant.name,
            priceDelta: variant.priceDelta.toFixed(2),
            isAvailable: variant.isAvailable ?? true,
            sortOrder: idx,
          })),
        );
      }
    }

    const variants = await tx
      .select()
      .from(menuItemVariants)
      .where(eq(menuItemVariants.menuItemId, id));

    return { ...updatedItem, variants };
  });

  if (!updatedResult) {
    return NextResponse.json({ error: "Menu item not found" }, { status: 404 });
  }

  return NextResponse.json({ item: updatedResult });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireActiveRestaurantAdmin();
  if ("errorResponse" in auth) return auth.errorResponse;

  const { id } = await context.params;
  if (!isUuid(id)) {
    return NextResponse.json({ error: "Menu item not found" }, { status: 404 });
  }
  const db = getDb();

  const deleted = await db
    .delete(menuItems)
    .where(
      and(
        eq(menuItems.id, id),
        eq(menuItems.restaurantId, auth.session.restaurant.id),
      ),
    )
    .returning({ id: menuItems.id });

  if (deleted.length === 0) {
    return NextResponse.json({ error: "Menu item not found" }, { status: 404 });
  }

  return NextResponse.json({ ok: true });
}
