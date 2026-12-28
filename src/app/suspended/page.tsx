import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AccountStatus } from "@/components/account-status";
import { getVerifiedSession, resolveRedirectPath } from "@/lib/auth";
import { getPlanPaymentInfo } from "@/lib/subscription";

export const metadata: Metadata = {
  title: "Subscription Suspended",
};

export const dynamic = "force-dynamic";

export default async function SuspendedPage() {
  const session = await getVerifiedSession();
  if (!session) {
    redirect("/login");
  }
  if (session.kind === "SUPER_ADMIN") {
    redirect("/super-admin");
  }
  if (session.restaurant.subscriptionStatus !== "SUSPENDED") {
    redirect(resolveRedirectPath(session));
  }

  const { id, name, slug, planOver } = session.restaurant;
  const canPay = planOver && session.staff.role === "OWNER";
  return (
    <AccountStatus
      status={planOver ? "over" : "suspended"}
      name={name}
      slug={slug}
      payment={canPay ? await getPlanPaymentInfo(id) : undefined}
    />
  );
}
