import { asc, eq } from "drizzle-orm";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import {
  MenuBuilder,
  type CategoryDTO,
  type MenuItemDTO,
} from "@/components/menu-builder";
import { getDb } from "@/db";
import {
  menuCategories,
  menuItems,
  menuItemVariants,
  restaurants,
} from "@/db/schema";
import { getVerifiedSession, resolveRedirectPath } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Menu",
};

export const dynamic = "force-dynamic";

export default async function AdminMenuPage() {
  const session = await getVerifiedSession();
  if (!session) redirect("/login");
  if (session.kind === "SUPER_ADMIN") redirect("/super-admin");
  if (session.restaurant.subscriptionStatus !== "ACTIVE") {
    redirect(resolveRedirectPath(session));
  }
  if (session.staff.role !== "OWNER" && session.staff.role !== "MANAGER") {
    redirect(resolveRedirectPath(session));
  }

  const db = getDb();
  const [[restaurant], categories, items, variants] = await Promise.all([
    db
      .select({ id: restaurants.id })
      .from(restaurants)
      .where(eq(restaurants.id, session.restaurant.id))
      .limit(1),
    db
      .select()
      .from(menuCategories)
      .where(eq(menuCategories.restaurantId, session.restaurant.id))
      .orderBy(asc(menuCategories.sortOrder), asc(menuCategories.createdAt)),
    db
      .select()
      .from(menuItems)
      .where(eq(menuItems.restaurantId, session.restaurant.id))
      .orderBy(asc(menuItems.sortOrder), asc(menuItems.createdAt)),
    db
      .select()
      .from(menuItemVariants)
      .where(eq(menuItemVariants.restaurantId, session.restaurant.id))
      .orderBy(asc(menuItemVariants.sortOrder)),
  ]);

  if (!restaurant) redirect("/login");

  const variantMap = new Map<string, typeof variants>();
  for (const v of variants) {
    const list = variantMap.get(v.menuItemId) || [];
    list.push(v);
    variantMap.set(v.menuItemId, list);
  }

  const categoryDTOs: CategoryDTO[] = categories.map((c) => ({
    id: c.id,
    name: c.name,
    sortOrder: c.sortOrder,
    isActive: c.isActive,
  }));

  const itemDTOs: MenuItemDTO[] = items.map((i) => ({
    id: i.id,
    categoryId: i.categoryId,
    name: i.name,
    description: i.description,
    ingredients: i.ingredients,
    allergens: i.allergens,
    tags: i.tags,
    price: i.price,
    imageUrl: i.imageUrl,
    isAvailable: i.isAvailable,
    defaultPrepMins: i.defaultPrepMins,
    sortOrder: i.sortOrder,
    variants: (variantMap.get(i.id) || []).map((v) => ({
      id: v.id,
      name: v.name,
      priceDelta: v.priceDelta,
      isAvailable: v.isAvailable,
    })),
  }));

  return (
    <MenuBuilder
      initialCategories={categoryDTOs}
      initialItems={itemDTOs}
    />
  );
}
