import { and, eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { AdminShell } from "@/components/admin-shell";
import { getDb } from "@/db";
import { restaurants, subscriptionPayments } from "@/db/schema";
import { getVerifiedSession, resolveRedirectPath } from "@/lib/auth";
import { daysLeft, REMIND_DAYS, serviceStopsAt } from "@/lib/plans";

export const dynamic = "force-dynamic";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getVerifiedSession();
  if (!session) {
    redirect("/login");
  }
  if (session.kind === "SUPER_ADMIN") {
    redirect("/super-admin");
  }
  if (session.restaurant.subscriptionStatus !== "ACTIVE") {
    redirect(resolveRedirectPath(session));
  }
  if (session.staff.role !== "OWNER" && session.staff.role !== "MANAGER") {
    redirect(resolveRedirectPath(session));
  }

  const db = getDb();
  const [restaurant] = await db
    .select({
      name: restaurants.name,
      accentColor: restaurants.accentColor,
      logoUrl: restaurants.logoUrl,
      plan: restaurants.subscriptionPlan,
    })
    .from(restaurants)
    .where(eq(restaurants.id, session.restaurant.id))
    .limit(1);

  if (!restaurant) {
    redirect("/login");
  }

  const endsAt = session.restaurant.planEndsAt;
  const left = endsAt && daysLeft(endsAt);
  const planNotice =
    endsAt && left !== null && left <= REMIND_DAYS
      ? {
          plan: restaurant.plan,
          daysLeft: left,
          stopsAt: serviceStopsAt(endsAt).toISOString(),
          checking:
            (await db.$count(
              subscriptionPayments,
              and(
                eq(subscriptionPayments.restaurantId, session.restaurant.id),
                eq(subscriptionPayments.status, "PENDING"),
              ),
            )) > 0,
        }
      : undefined;

  return (
    <AdminShell
      restaurant={restaurant}
      user={{ name: session.staff.name, role: session.staff.role }}
      supportSession={session.supportSession}
      planNotice={planNotice}
    >
      {children}
    </AdminShell>
  );
}
