import { Clock, RefreshCw, XCircle } from "lucide-react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LogoutButton } from "@/components/logout-button";
import { BlurFade } from "@/components/motion-primitives";
import {
  BorderBeamCard,
  MagicCard,
  ShimmerLink,
} from "@/components/ui/magic-ui";
import { getVerifiedSession, resolveRedirectPath } from "@/lib/auth";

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

  const isRejected = subscriptionStatus === "REJECTED";

  const content = (
    <div className="p-7 text-center sm:p-8">
      <div
        className={`mx-auto flex h-12 w-12 items-center justify-center rounded-2xl ${
          isRejected
            ? "bg-rose-50 text-rose-600"
            : "bg-amber-50 text-amber-600"
        }`}
      >
        {isRejected ? (
          <XCircle className="h-6 w-6" />
        ) : (
          <Clock className="h-6 w-6" />
        )}
      </div>

      <span
        className={`mt-4 inline-flex items-center rounded-full px-3 py-1 font-mono text-[11px] font-medium uppercase tracking-[0.03em] ${
          isRejected
            ? "bg-rose-50 text-rose-700"
            : "bg-amber-50 text-amber-800"
        }`}
      >
        {isRejected ? "Application Declined" : "Pending Super Admin Review"}
      </span>

      <h1 className="font-display mt-3 text-2xl font-bold tracking-[-0.02em] text-zinc-900">
        {isRejected
          ? "Application Not Approved"
          : "Awaiting Super Admin Approval"}
      </h1>

      <p className="mx-auto mt-2.5 max-w-[46ch] text-sm leading-[1.6] text-zinc-600">
        {isRejected ? (
          <>
            Your application for <span className="font-semibold">{name}</span>{" "}
            (
            <code className="rounded-md bg-zinc-100 px-1.5 py-0.5 font-mono text-xs tabular-nums text-zinc-800">
              {slug}
            </code>
            ) was declined. Please contact TableOS support if this was
            unexpected.
          </>
        ) : (
          <>
            Thanks for registering <span className="font-semibold">{name}</span>{" "}
            (
            <code className="rounded-md bg-zinc-100 px-1.5 py-0.5 font-mono text-xs tabular-nums text-zinc-800">
              {slug}
            </code>
            ). The TableOS Super Admin will review and activate your workspace
            shortly.
          </>
        )}
      </p>

      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        {!isRejected && (
          <ShimmerLink
            href="/pending-approval"
            className="rounded-xl px-5 py-2.5 text-sm font-bold"
          >
            <RefreshCw className="h-4 w-4" />
            Check Status
          </ShimmerLink>
        )}
        <LogoutButton />
      </div>
    </div>
  );

  return (
    <main className="relative flex min-h-screen flex-col justify-center overflow-hidden bg-[#FAF8F5] px-5 py-10">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 left-1/2 h-72 w-[500px] -translate-x-1/2 rounded-full bg-gradient-to-r from-amber-300/20 via-[#EA580C]/10 to-emerald-300/12 blur-3xl"
      />
      <div className="relative mx-auto w-full max-w-lg">
        <BlurFade>
          {isRejected ? (
            <MagicCard className="rounded-3xl">{content}</MagicCard>
          ) : (
            <BorderBeamCard>{content}</BorderBeamCard>
          )}
        </BlurFade>
      </div>
    </main>
  );
}
