"use client";

import { useAdmin } from "@/components/admin-shell";
import { PlanPayment, type PlanPaymentInfo } from "@/components/plan-payment";
import { PageTitle, Panel } from "@/components/ui/admin-parts";
import { formatTaka } from "@/lib/money";
import { formatDay, PLAN_COPY } from "@/lib/plan-copy";

export function PlanPage({
  info,
  maxTables,
  endsAt,
  isOwner,
}: {
  info: PlanPaymentInfo;
  maxTables: number;
  endsAt: string | null;
  isOwner: boolean;
}) {
  const { lang } = useAdmin();
  const t = PLAN_COPY[lang];
  return (
    <div className="max-w-2xl">
      <PageTitle title={t.title} />
      <Panel title={t.now(t.names[info.plan], maxTables)} className="mt-5">
        <p>
          {!endsAt
            ? t.noEnd
            : (info.plan === "TRIAL" ? t.trialEnds : t.ends)(formatDay(endsAt, lang))}
        </p>
        <p className="text-(--text-muted)">{t.using(info.tableCount)}</p>
      </Panel>
      {endsAt && (
        <Panel title={t.payTitle} className="mt-4">
          <div className="mt-2">
            {isOwner ? (
              <PlanPayment lang={lang} info={info} />
            ) : (
              <p>{t.ownerOnly}</p>
            )}
          </div>
        </Panel>
      )}
      {info.payments.length > 0 && (
        <Panel title={t.history} className="mt-4">
          <ul>
            {info.payments.map((payment) => (
              <li
                key={payment.id}
                className="flex flex-wrap justify-between gap-x-6 gap-y-1 border-t border-(--border-subtle) py-3 leading-snug first:border-0"
              >
                <div className="min-w-0">
                  <p>
                    {t.names[payment.plan]}, {formatTaka(payment.amount)}
                  </p>
                  <p className="type-small text-(--text-muted) wrap-anywhere">
                    {t.methods[payment.method]}, TrxID {payment.trxId}
                  </p>
                </div>
                <div className="sm:text-right">
                  <p>
                    {t.states[payment.status]}
                    {payment.paidUntil &&
                      `, ${t.until(formatDay(payment.paidUntil, lang))}`}
                  </p>
                  <p className="type-small text-(--text-muted)">
                    {formatDay(payment.createdAt, lang)}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </Panel>
      )}
    </div>
  );
}
