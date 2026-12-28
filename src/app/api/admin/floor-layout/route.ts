import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/db";
import { restaurants } from "@/db/schema";
import { getVerifiedSession } from "@/lib/auth";
import { readJson } from "@/lib/read-json";

const floorLayoutSchema = z.object({
  floorShape: z.enum([
    "RECTANGLE",
    "L_SHAPE",
    "L_SHAPE_RIGHT",
    "U_SHAPE",
    "OPEN_STUDIO",
  ]),
  snapToGrid: z.boolean(),
  landmarks: z
    .array(
      z.object({
        id: z.string().min(1).max(60),
        kind: z.enum(["ENTRANCE", "KITCHEN", "CASHIER", "BAR", "RESTROOM"]),
        label: z.string().trim().min(1).max(40),
        x: z.number().min(2).max(98),
        y: z.number().min(2).max(98),
        rotation: z.number().min(0).max(360),
      }),
    )
    .max(24),
  partitions: z
    .array(
      z.object({
        id: z.string().min(1).max(60),
        kind: z.enum(["WALL", "GLASS", "ROOM_ZONE"]),
        label: z.string().trim().max(40),
        x: z.number().min(0).max(98),
        y: z.number().min(0).max(98),
        width: z.number().min(2).max(100),
        height: z.number().min(1).max(100),
        rotation: z.number().min(0).max(360),
      }),
    )
    .max(40),
});

export async function PATCH(request: Request) {
  const session = await getVerifiedSession();
  if (!session || session.kind !== "RESTAURANT_STAFF") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (session.staff.role !== "OWNER" && session.staff.role !== "MANAGER") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  if (session.restaurant.subscriptionStatus !== "ACTIVE") {
    return NextResponse.json(
      { error: "Restaurant is not active" },
      { status: 403 },
    );
  }

  let body: unknown;
  try {
    body = await readJson(request, 500_000);
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const parsed = floorLayoutSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid floor layout" },
      { status: 400 },
    );
  }

  const db = getDb();
  const [updated] = await db
    .update(restaurants)
    .set({
      floorLayout: parsed.data,
      updatedAt: new Date(),
    })
    .where(eq(restaurants.id, session.restaurant.id))
    .returning({ floorLayout: restaurants.floorLayout });

  if (!updated) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  return NextResponse.json({ floorLayout: updated.floorLayout });
}
