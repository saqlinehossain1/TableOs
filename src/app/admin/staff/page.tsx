import { desc, eq } from "drizzle-orm";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import type { StaffItem } from "@/components/admin-dashboard";
import { StaffManager } from "@/components/staff-manager";
import { getDb } from "@/db";
import { staffMembers } from "@/db/schema";
import { getVerifiedSession, resolveRedirectPath } from "@/lib/auth";
import { decryptText } from "@/lib/crypto";
import { mayManagePerson } from "@/lib/owner-only";
import { listDevices } from "@/lib/staff-device";

export const metadata: Metadata = {
  title: "Staff",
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
  const [staffRows, devices] = await Promise.all([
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
    listDevices(session.restaurant.id),
  ]);

  const myRole = session.staff.role;
  const serializedStaff: StaffItem[] = staffRows.map((row) => ({
    id: row.id,
    name: row.name,
    role: row.role,
    isActive: row.isActive,
    hasPin: Boolean(row.pinHash),
    pin:
      row.pinEncrypted && mayManagePerson(myRole, row.role)
        ? decryptText(row.pinEncrypted)
        : null,
    createdAt: row.createdAt.toISOString(),
  }));

  return <StaffManager initialStaff={serializedStaff} initialDevices={devices} />;
}
