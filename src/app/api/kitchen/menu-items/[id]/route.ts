import { and, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/db";
import { menuItems } from "@/db/schema";
import { readJson } from "@/lib/read-json";
import { requireActiveRestaurantStaff } from "@/lib/staff-guard";
import { kitchenToggleItemSchema } from "@/lib/validation";

const uuidSchema = z.string().uuid();

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireActiveRestaurantStaff(["OWNER", "MANAGER", "KITCHEN"]);
  if ("errorResponse" in auth) return auth.errorResponse;

  const { id } = await context.params;
  if (!uuidSchema.safeParse(id).success) {
    return NextResponse.json({ error: "Invalid item id" }, { status: 400 });
  }

  let body: unknown;
  try {
    body = await readJson(request);
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const parsed = kitchenToggleItemSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid payload" },
      { status: 400 },
    );
  }

  const db = getDb();
  const [updated] = await db
    .update(menuItems)
    .set({
      isAvailable: parsed.data.isAvailable,
      updatedAt: new Date(),
    })
    .where(
      and(
        eq(menuItems.id, id),
        eq(menuItems.restaurantId, auth.session.restaurant.id),
      ),
    )
    .returning({
      id: menuItems.id,
      name: menuItems.name,
      isAvailable: menuItems.isAvailable,
    });

  if (!updated) {
    return NextResponse.json({ error: "Menu item not found" }, { status: 404 });
  }

  return NextResponse.json({ item: updated });
}
