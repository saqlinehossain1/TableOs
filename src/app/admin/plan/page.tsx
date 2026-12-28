import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { PlanPage } from "@/components/plan-page";
import { getVerifiedSession, resolveRedirectPath } from "@/lib/auth";
import { getPlanPaymentInfo } from "@/lib/subscription";

export const metadata: Metadata = {
  title: "Plan",
};

export const dynamic = "force-dynamic";

export default async function AdminPlanPage() {
  const session = await getVerifiedSession();
  if (!session) redirect("/login");
  if (session.kind === "SUPER_ADMIN") redirect("/super-admin");
  const { restaurant, staff } = session;
  if (
    restaurant.subscriptionStatus !== "ACTIVE" ||
    (staff.role !== "OWNER" && staff.role !== "MANAGER")
  ) {
    redirect(resolveRedirectPath(session));
  }

  return (
    <PlanPage
      info={await getPlanPaymentInfo(restaurant.id)}
      maxTables={restaurant.maxTables}
      endsAt={restaurant.planEndsAt?.toISOString() ?? null}
      isOwner={staff.role === "OWNER"}
    />
  );
}
