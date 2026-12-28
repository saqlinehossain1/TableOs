import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AccountPage } from "@/components/account-page";
import { getVerifiedSession, resolveRedirectPath } from "@/lib/auth";
import { MIN_PASSWORD } from "@/lib/password-rules";

export const metadata: Metadata = {
  title: "Email and password",
};

export const dynamic = "force-dynamic";

export default async function AdminAccountPage() {
  const session = await getVerifiedSession();
  if (!session) redirect("/login");
  if (session.kind === "SUPER_ADMIN") redirect("/super-admin/account");
  const { restaurant, staff, account, supportSession } = session;
  if (
    restaurant.subscriptionStatus !== "ACTIVE" ||
    (staff.role !== "OWNER" && staff.role !== "MANAGER")
  ) {
    redirect(resolveRedirectPath(session));
  }

  return (
    <AccountPage
      email={account && !supportSession ? account.email : null}
      minPassword={MIN_PASSWORD}
    />
  );
}
