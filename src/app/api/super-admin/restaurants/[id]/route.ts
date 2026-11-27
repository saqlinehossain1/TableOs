import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { auditLogs, restaurants } from "@/db/schema";
import { getVerifiedSession } from "@/lib/auth";
import { superAdminRestaurantUpdateSchema } from "@/lib/validation";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const session = await getVerifiedSession();
  if (!session || session.kind !== "SUPER_ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await context.params;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const parsed = superAdminRestaurantUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid update payload" },
      { status: 400 },
    );
  }

  const db = getDb();
  const [existing] = await db
    .select()
    .from(restaurants)
    .where(eq(restaurants.id, id))
    .limit(1);

  if (!existing) {
    return NextResponse.json({ error: "Restaurant not found" }, { status: 404 });
  }

  const updates = parsed.data;
  const [updated] = await db
    .update(restaurants)
    .set({
      ...(updates.subscriptionStatus
        ? { subscriptionStatus: updates.subscriptionStatus }
        : {}),
      ...(updates.subscriptionPlan
        ? { subscriptionPlan: updates.subscriptionPlan }
        : {}),
      ...(updates.maxTables !== undefined
        ? { maxTables: updates.maxTables }
        : {}),
      updatedAt: new Date(),
    })
    .where(eq(restaurants.id, id))
    .returning();

  const action =
    updates.subscriptionStatus === "ACTIVE" &&
    existing.subscriptionStatus === "PENDING_APPROVAL"
      ? "RESTAURANT_APPROVED"
      : updates.subscriptionStatus === "SUSPENDED"
        ? "RESTAURANT_SUSPENDED"
        : updates.subscriptionStatus === "REJECTED"
          ? "RESTAURANT_REJECTED"
          : "RESTAURANT_UPDATED";

  await db.insert(auditLogs).values({
    actorAccountId: session.account.id,
    targetRestaurantId: id,
    action,
    metadata: JSON.stringify({
      previousStatus: existing.subscriptionStatus,
      nextStatus: updated.subscriptionStatus,
      plan: updated.subscriptionPlan,
      maxTables: updated.maxTables,
    }),
  });

  return NextResponse.json({ restaurant: updated });
}
