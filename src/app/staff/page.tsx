import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { WaiterDashboard } from "@/components/waiter-dashboard";
import { getVerifiedSession, resolveRedirectPath } from "@/lib/auth";
import { getWaiterBoardData } from "@/lib/staff-board-data";

export const metadata: Metadata = {
  title: "Waiter Portal",
};

export const dynamic = "force-dynamic";

export default async function StaffPortalPage() {
  const session = await getVerifiedSession();
  if (!session) {
    redirect("/staff-login");
  }
  if (session.kind === "SUPER_ADMIN") {
    redirect("/super-admin");
  }
  if (session.restaurant.subscriptionStatus !== "ACTIVE") {
    redirect(resolveRedirectPath(session));
  }
  if (session.staff.role === "KITCHEN") {
    redirect("/kitchen");
  }

  const initialBoard = await getWaiterBoardData(session.restaurant.id);

  return (
    <WaiterDashboard
      restaurant={{
        name: session.restaurant.name,
        slug: session.restaurant.slug,
        accentColor: session.restaurant.accentColor,
        logoUrl: session.restaurant.logoUrl,
      }}
      staff={session.staff}
      initialBoard={initialBoard}
    />
  );
}
