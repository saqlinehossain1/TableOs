import { redirect } from "next/navigation";
import { SuperAdminShell } from "@/components/super-admin-shell";
import { getVerifiedSession } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function SuperAdminLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const session = await getVerifiedSession();
  if (!session || session.kind !== "SUPER_ADMIN") redirect("/login");

  return (
    <SuperAdminShell name={session.account.fullName}>{children}</SuperAdminShell>
  );
}
