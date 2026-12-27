import { asc, eq } from "drizzle-orm";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import type { AdminRestaurantInfo } from "@/components/admin-dashboard";
import { TableManager, type TableDTO } from "@/components/table-manager";
import { getDb } from "@/db";
import { restaurants, restaurantTables } from "@/db/schema";
import { getVerifiedSession, resolveRedirectPath } from "@/lib/auth";
import { decryptText } from "@/lib/crypto";
import { normalizeFloorLayout } from "@/lib/floor-layout";

export const metadata: Metadata = {
  title: "Tables & QR",
};

export const dynamic = "force-dynamic";

export default async function AdminTablesPage() {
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
  const [[restaurant], tables] = await Promise.all([
    db
      .select()
      .from(restaurants)
      .where(eq(restaurants.id, session.restaurant.id))
      .limit(1),
    db
      .select()
      .from(restaurantTables)
      .where(eq(restaurantTables.restaurantId, session.restaurant.id))
      .orderBy(asc(restaurantTables.createdAt)),
  ]);

  if (!restaurant) redirect("/login");

  const restaurantInfo: AdminRestaurantInfo = {
    id: restaurant.id,
    name: restaurant.name,
    slug: restaurant.slug,
    phone: restaurant.phone,
    address: restaurant.address,
    accentColor: restaurant.accentColor,
    logoUrl: restaurant.logoUrl,
    wifiSsid: restaurant.wifiSsid,
    wifiPassword: restaurant.wifiPasswordEnc
      ? decryptText(restaurant.wifiPasswordEnc)
      : null,
    googleReviewUrl: restaurant.googleReviewUrl,
    vatPercent: restaurant.vatPercent,
    subscriptionPlan: restaurant.subscriptionPlan,
    subscriptionStatus: restaurant.subscriptionStatus,
    maxTables: restaurant.maxTables,
  };

  const tableDTOs: TableDTO[] = tables.map((t) => ({
    id: t.id,
    tableLabel: t.tableLabel,
    capacity: t.capacity,
    qrToken: t.qrToken,
    posX: t.posX,
    posY: t.posY,
    tableType: t.tableType === "VIP" ? "VIP" : "REGULAR",
    shape:
      t.shape === "ROUND" || t.shape === "RECTANGLE" ? t.shape : "SQUARE",
    isReserved: t.isReserved,
    isActive: t.isActive,
  }));

  return (
    <TableManager
      userName={session.staff.name}
      restaurant={restaurantInfo}
      initialTables={tableDTOs}
      initialFloorLayout={normalizeFloorLayout(restaurant.floorLayout)}
      supportSession={
        session.supportSession
          ? { impersonatorName: session.supportSession.impersonatorName }
          : undefined
      }
    />
  );
}
