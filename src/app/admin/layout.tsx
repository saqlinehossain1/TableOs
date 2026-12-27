import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { AdminNav } from "@/components/admin-nav";
import { AdminPageTransition } from "@/components/admin-page-transition";
import { getDb } from "@/db";
import { restaurants } from "@/db/schema";
import { getVerifiedSession, resolveRedirectPath } from "@/lib/auth";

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
      slug: restaurants.slug,
      accentColor: restaurants.accentColor,
      logoUrl: restaurants.logoUrl,
      subscriptionStatus: restaurants.subscriptionStatus,
    })
    .from(restaurants)
    .where(eq(restaurants.id, session.restaurant.id))
    .limit(1);

  if (!restaurant) {
    redirect("/login");
  }

  return (
    <div
      className="min-h-screen bg-transparent"
      style={
        {
          "--restaurant-accent": restaurant.accentColor,
          "--accent-primary": restaurant.accentColor,
        } as React.CSSProperties
      }
    >
      <AdminNav
        restaurantName={restaurant.name}
        restaurantSlug={restaurant.slug}
        accentColor={restaurant.accentColor}
        logoUrl={restaurant.logoUrl}
        subscriptionStatus={restaurant.subscriptionStatus}
        userName={session.staff.name}
        userRole={session.staff.role}
        supportSession={session.supportSession}
      />
      <AdminPageTransition>{children}</AdminPageTransition>
    </div>
  );
}
