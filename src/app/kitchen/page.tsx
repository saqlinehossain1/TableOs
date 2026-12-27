import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { KitchenDashboard } from "@/components/kitchen-dashboard";
import { getVerifiedSession, resolveRedirectPath } from "@/lib/auth";
import { getKitchenBoardData } from "@/lib/staff-board-data";

export const metadata: Metadata = {
  title: "Kitchen KDS",
};

export const dynamic = "force-dynamic";

export default async function KitchenPortalPage() {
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
  if (session.staff.role === "WAITER") {
    redirect("/staff");
  }

  const initialBoard = await getKitchenBoardData(session.restaurant.id);

  return (
    <KitchenDashboard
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
