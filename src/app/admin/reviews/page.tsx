import { desc, eq } from "drizzle-orm";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import type {
  AdminRestaurantInfo,
  AdminReviewItem,
} from "@/components/admin-dashboard";
import { ReviewsDashboard } from "@/components/reviews-dashboard";
import { getDb } from "@/db";
import { restaurants, restaurantTables, reviews } from "@/db/schema";
import { getVerifiedSession, resolveRedirectPath } from "@/lib/auth";
import { decryptText } from "@/lib/crypto";

export const metadata: Metadata = {
  title: "Reviews & Feedback",
};

export const dynamic = "force-dynamic";

export default async function AdminReviewsPage() {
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
  const [[restaurant], reviewRows] = await Promise.all([
    db
      .select()
      .from(restaurants)
      .where(eq(restaurants.id, session.restaurant.id))
      .limit(1),
    db
      .select({
        id: reviews.id,
        rating: reviews.rating,
        comment: reviews.comment,
        customerName: reviews.customerName,
        customerPhone: reviews.customerPhone,
        createdAt: reviews.createdAt,
        tableLabel: restaurantTables.tableLabel,
      })
      .from(reviews)
      .leftJoin(restaurantTables, eq(reviews.tableId, restaurantTables.id))
      .where(eq(reviews.restaurantId, session.restaurant.id))
      .orderBy(desc(reviews.createdAt))
      .limit(100),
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

  const serializedReviews: AdminReviewItem[] = reviewRows.map((row) => ({
    id: row.id,
    rating: row.rating,
    comment: row.comment,
    customerName: row.customerName,
    customerPhone: row.customerPhone,
    tableLabel: row.tableLabel || "Table",
    createdAt: row.createdAt.toISOString(),
  }));

  return (
    <ReviewsDashboard
      userName={session.staff.name}
      restaurant={restaurantInfo}
      reviews={serializedReviews}
      supportSession={
        session.supportSession
          ? { impersonatorName: session.supportSession.impersonatorName }
          : undefined
      }
    />
  );
}
