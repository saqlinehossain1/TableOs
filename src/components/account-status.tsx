"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { AuthShell } from "@/components/auth-shell";
import { ContactLinks } from "@/components/contact-links";
import { LogoutButton } from "@/components/logout-button";
import { PlanPayment, type PlanPaymentInfo } from "@/components/plan-payment";
import { BusyButton } from "@/components/ui/staff-parts";
import { useStaffPrefs } from "@/components/ui/staff-header";
import { AUTH_COPY } from "@/lib/auth-copy";
import { PLAN_COPY } from "@/lib/plan-copy";
import { STAFF_COPY } from "@/lib/staff-copy";

/** Why a signed-in restaurant cannot get further, and what to do about it. */
export function AccountStatus({
  status,
  name,
  slug,
  payment,
}: {
  status: "waiting" | "declined" | "suspended" | "over";
  name: string;
  slug: string;
  /** Only for the owner, and only when paying helps. */
  payment?: PlanPaymentInfo;
}) {
  const prefs = useStaffPrefs("waiter");
  const t = AUTH_COPY[prefs.lang];
  const planWords = PLAN_COPY[prefs.lang];
  const common = STAFF_COPY[prefs.lang];
  const router = useRouter();
  const [checking, startCheck] = useTransition();
  const [result, setResult] = useState<"noChange" | "offline" | null>(null);

  return (
    <AuthShell prefs={prefs} scene="status" title={status === "over" ? planWords.overTitle : t.status[`${status}Title`]}>
      <p className="mt-3 wrap-anywhere">
        {status === "over"
          ? (payment ? planWords.over : planWords.overStaff)(name)
          : t.status[status](name)}
      </p>
      <p className="type-small mt-2 text-(--text-muted) wrap-anywhere">
        {t.code}: {slug}
      </p>
      {payment && (
        <section
          aria-labelledby="payment"
          className="mt-6 border-t border-(--border-subtle) pt-5"
        >
          <h2 id="payment" className="font-semibold">
            {status === "over" ? planWords.payTitle : planWords.startPaid}
          </h2>
          {status === "waiting" && (
            <p className="text-(--text-muted)">{planWords.startPaidNote}</p>
          )}
          <div className="mb-6 mt-4">
            <PlanPayment lang={prefs.lang} info={payment} />
          </div>
        </section>
      )}
      <div className="mt-4">
        <ContactLinks lang={prefs.lang} />
      </div>
      <div className="mt-6 flex flex-wrap gap-3 *:flex-[1_1_12rem]">
        {/* The page moves on by itself when the server sees a new status. */}
        <BusyButton
          busy={checking}
          className="is-primary"
          onClick={() => {
            // Refreshing without a connection would replace this page with the
            // browser's own error page.
            if (!navigator.onLine) {
              setResult("offline");
              return;
            }
            setResult("noChange");
            startCheck(() => router.refresh());
          }}
        >
          {checking ? t.status.checking : t.status.check}
        </BusyButton>
        <LogoutButton
          baseClassName="ui-button"
          label={common.signOut}
          busyLabel={common.signingOut}
          failedLabel={common.signOutFailed}
        />
      </div>
      <p role="status" className="mt-3 text-(--text-muted)">
        {!checking &&
          result &&
          (result === "offline" ? t.offline : t.status.noChange)}
      </p>
    </AuthShell>
  );
}
