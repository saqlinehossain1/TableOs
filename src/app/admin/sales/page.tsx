import { eq } from "drizzle-orm";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import type { AdminRestaurantInfo } from "@/components/admin-dashboard";
import { SalesDashboard } from "@/components/sales-dashboard";
import { getDb } from "@/db";
import { restaurants } from "@/db/schema";
import { getVerifiedSession, resolveRedirectPath } from "@/lib/auth";
import { decryptText } from "@/lib/crypto";
import { getRestaurantSalesReport } from "@/lib/sales-analytics";

export const metadata: Metadata = {
  title: "Sales & Z-Report",
};

export const dynamic = "force-dynamic";

export default async function AdminSalesPage() {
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
  const [[restaurant], initialReport] = await Promise.all([
    db
      .select()
      .from(restaurants)
      .where(eq(restaurants.id, session.restaurant.id))
      .limit(1),
    getRestaurantSalesReport(session.restaurant.id, "day"),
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

  return (
    <SalesDashboard
      userName={session.staff.name}
      restaurant={restaurantInfo}
      initialReport={initialReport}
      supportSession={
        session.supportSession
          ? { impersonatorName: session.supportSession.impersonatorName }
          : undefined
      }
    />
  );
}
