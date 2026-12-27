import { desc, eq } from "drizzle-orm";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import type {
  AdminRestaurantInfo,
  StaffItem,
} from "@/components/admin-dashboard";
import { StaffManager } from "@/components/staff-manager";
import { getDb } from "@/db";
import { restaurants, staffMembers } from "@/db/schema";
import { getVerifiedSession, resolveRedirectPath } from "@/lib/auth";
import { decryptText } from "@/lib/crypto";

export const metadata: Metadata = {
  title: "Staff & PINs",
};

export const dynamic = "force-dynamic";

export default async function AdminStaffPage() {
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
  const [[restaurant], staffRows] = await Promise.all([
    db
      .select()
      .from(restaurants)
      .where(eq(restaurants.id, session.restaurant.id))
      .limit(1),
    db
      .select({
        id: staffMembers.id,
        name: staffMembers.name,
        role: staffMembers.role,
        isActive: staffMembers.isActive,
        pinHash: staffMembers.pinHash,
        pinEncrypted: staffMembers.pinEncrypted,
        createdAt: staffMembers.createdAt,
      })
      .from(staffMembers)
      .where(eq(staffMembers.restaurantId, session.restaurant.id))
      .orderBy(desc(staffMembers.createdAt)),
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

  const serializedStaff: StaffItem[] = staffRows.map((row) => ({
    id: row.id,
    name: row.name,
    role: row.role,
    isActive: row.isActive,
    hasPin: Boolean(row.pinHash),
    pin: row.pinEncrypted ? decryptText(row.pinEncrypted) : null,
    createdAt: row.createdAt.toISOString(),
  }));

  return (
    <StaffManager
      userName={session.staff.name}
      restaurant={restaurantInfo}
      initialStaff={serializedStaff}
      supportSession={
        session.supportSession
          ? { impersonatorName: session.supportSession.impersonatorName }
          : undefined
      }
    />
  );
}
