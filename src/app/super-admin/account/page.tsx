import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AccountPage } from "@/components/account-page";
import { getVerifiedSession } from "@/lib/auth";
import { MIN_ADMIN_PASSWORD } from "@/lib/password-rules";

export const metadata: Metadata = {
  title: "Email and password",
};

export const dynamic = "force-dynamic";

export default async function SuperAdminAccountPage() {
  const session = await getVerifiedSession();
  if (!session || session.kind !== "SUPER_ADMIN") redirect("/login");

  return (
    <AccountPage
      isSuperAdmin
      email={session.account.email}
      minPassword={MIN_ADMIN_PASSWORD}
    />
  );
}
