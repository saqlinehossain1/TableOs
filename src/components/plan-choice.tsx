import { formatTaka } from "@/lib/money";
import { PLAN_COPY } from "@/lib/plan-copy";
import { type PlanId, PLANS } from "@/lib/plans";
import type { StaffLang } from "@/lib/staff-copy";

/** Plans as radio rows. `fits` marks the one that suits the number of tables. */
export function PlanChoice<Id extends PlanId>({
  lang,
  label,
  plans,
  value,
  onChange,
  fits,
  tooSmall,
}: {
  lang: StaffLang;
  label: string;
  plans: Id[];
  value: Id;
  onChange: (plan: Id) => void;
  fits?: PlanId;
  /** Plans that cannot be chosen, with the reason. */
  tooSmall?: Partial<Record<PlanId, string>>;
}) {
  const t = PLAN_COPY[lang];
  return (
    <fieldset>
      <legend className="mb-1 font-semibold">{label}</legend>
      <div className="space-y-2">
        {plans.map((plan) => (
          <label
            key={plan}
            className="flex min-h-14 cursor-pointer items-center gap-3 rounded-[10px] border border-(--border-control) px-4 py-2 leading-snug has-checked:border-(--accent-text) has-checked:bg-(--surface-container) has-disabled:cursor-not-allowed has-disabled:border-dashed has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-(--text-primary)"
          >
            <input
              type="radio"
              name="plan"
              value={plan}
              checked={value === plan}
              disabled={Boolean(tooSmall?.[plan])}
              onChange={() => onChange(plan)}
              className="h-5 w-5 shrink-0 accent-(--accent-text) outline-none"
            />
            <span className="min-w-0 flex-1">
              <span className="font-semibold">{t.names[plan]}</span>
              <span className="type-small block text-(--text-muted)">
                {tooSmall?.[plan] ?? t.limit(plan)}
              </span>
              {fits === plan && (
                <span className="type-small block font-semibold text-(--accent-text)">
                  {t.fits}
                </span>
              )}
            </span>
            <span className="shrink-0 text-right tabular-nums">
              {t.price(plan, formatTaka(PLANS[plan].price))}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
