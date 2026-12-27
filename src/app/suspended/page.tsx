import { ShieldAlert } from "lucide-react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LogoutButton } from "@/components/logout-button";
import { BlurFade } from "@/components/motion-primitives";
import { MagicCard } from "@/components/ui/magic-ui";
import { getVerifiedSession, resolveRedirectPath } from "@/lib/auth";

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

  return (
    <main className="relative flex min-h-screen flex-col justify-center overflow-hidden bg-transparent px-5 py-10">
      <div className="relative mx-auto w-full max-w-lg">
        <BlurFade>
          <MagicCard className="rounded-3xl border-rose-200 p-7 text-center sm:p-8">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-50 text-rose-600">
              <ShieldAlert className="h-6 w-6" />
            </div>

            <span className="mt-4 inline-flex items-center rounded-full bg-rose-50 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.06em] text-rose-700">
              Subscription Paused
            </span>

            <h1 className="font-display mt-3 text-2xl font-semibold tracking-[-0.02em] text-[#1C211E]">
              Workspace Temporarily Suspended
            </h1>

            <p className="mx-auto mt-2.5 max-w-[46ch] text-sm leading-[1.6] text-[#5F665E]">
              Access for{" "}
              <span className="font-semibold text-zinc-900">
                {session.restaurant.name}
              </span>{" "}
              (
              <code className="rounded-md bg-zinc-100 px-1.5 py-0.5 font-mono text-xs tabular-nums text-zinc-800">
                {session.restaurant.slug}
              </code>
              ) is currently paused by the TableOS administrator. All your menu,
              tables, and sales data are safely preserved—please settle your
              subscription to restore access.
            </p>

            <div className="mt-6 flex justify-center">
              <LogoutButton />
            </div>
          </MagicCard>
        </BlurFade>
      </div>
    </main>
  );
}
