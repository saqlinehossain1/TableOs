import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AccountStatus } from "@/components/account-status";
import { getVerifiedSession, resolveRedirectPath } from "@/lib/auth";
import { getPlanPaymentInfo } from "@/lib/subscription";

export const metadata: Metadata = {
  title: "Application Status",
};

export const dynamic = "force-dynamic";

export default async function PendingApprovalPage() {
  const session = await getVerifiedSession();
  if (!session) {
    redirect("/login");
  }
  if (session.kind === "SUPER_ADMIN") {
    redirect("/super-admin");
  }

  const { subscriptionStatus, name, slug } = session.restaurant;
  if (subscriptionStatus === "ACTIVE") {
    redirect(resolveRedirectPath(session));
  }
  if (subscriptionStatus === "SUSPENDED") {
    redirect("/suspended");
  }

  const canPay =
    subscriptionStatus === "PENDING_APPROVAL" && session.staff.role === "OWNER";

  return (
    <AccountStatus
      payment={canPay ? await getPlanPaymentInfo(session.restaurant.id) : undefined}
      status={subscriptionStatus === "REJECTED" ? "declined" : "waiting"}
      name={name}
      slug={slug}
    />
  );
}
