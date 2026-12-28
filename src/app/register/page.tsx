"use client";

import Link from "next/link";
import { type FormEvent, use, useEffect, useRef, useState } from "react";
import {
  AuthField,
  AuthShell,
  commonFailure,
  OtherWays,
  PasswordField,
  SubmitButton,
  useAuthRequest,
} from "@/components/auth-shell";
import { PlanChoice } from "@/components/plan-choice";
import { Notice } from "@/components/ui/app-kit";
import { useStaffPrefs } from "@/components/ui/staff-header";
import { AUTH_COPY, type RegisterField } from "@/lib/auth-copy";
import { PLAN_COPY } from "@/lib/plan-copy";
import { PLAN_IDS, planForTables, type PlanId, PLANS } from "@/lib/plans";
import { registerRestaurantSchema, slugifyRestaurantName } from "@/lib/validation";

const EMPTY: Record<RegisterField, string> = {
  restaurantName: "",
  slug: "",
  phone: "",
  address: "",
  ownerName: "",
  email: "",
  password: "",
};
/** Fields of each step. The plan step has none that can be wrong. */
const STEPS: RegisterField[][] = [
  ["restaurantName", "slug", "phone", "address"],
  ["ownerName", "email", "password"],
  [],
];
const ORDER = STEPS.flat();

type Problems = Partial<Record<RegisterField, string>>;

export default function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ plan?: string | string[] }>;
}) {
  const linked = String(use(searchParams).plan ?? "").toUpperCase();
  const prefs = useStaffPrefs("waiter");
  const t = AUTH_COPY[prefs.lang];
  const words = t.register;
  const planWords = PLAN_COPY[prefs.lang];
  const request = useAuthRequest();
  const formRef = useRef<HTMLFormElement>(null);
  const stepRef = useRef<HTMLHeadingElement>(null);
  const [step, setStep] = useState(0);
  /** What gets the focus once its step is on screen: a field, or the heading. */
  const [focus, setFocus] = useState<{ field?: RegisterField } | null>(null);
  const [values, setValues] = useState(EMPTY);
  const [plan, setPlan] = useState<PlanId>(
    PLAN_IDS.find((id) => id === linked) ?? "TRIAL",
  );
  const [tables, setTables] = useState("");
  const [codeEdited, setCodeEdited] = useState(false);
  const [problems, setProblems] = useState<Problems>({});
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!focus) return;
    if (focus.field) {
      formRef.current
        ?.querySelector<HTMLInputElement>(`[name="${focus.field}"]`)
        ?.focus();
    } else stepRef.current?.focus();
  }, [focus]);

  function change(field: RegisterField, value: string) {
    // The code follows the name until someone writes their own.
    const alsoCode = field === "restaurantName" && !codeEdited;
    setValues({
      ...values,
      [field]: value,
      ...(alsoCode && { slug: slugifyRestaurantName(value) }),
    });
    setProblems({ ...problems, [field]: undefined, ...(alsoCode && { slug: undefined }) });
  }

  function goTo(next: number) {
    setStep(next);
    setError(null);
    setFocus({});
  }

  /** Marks what is wrong and opens the step that has the first of them. */
  function mark(next: Problems) {
    setProblems(next);
    setError(words.check);
    const first = ORDER.find((field) => next[field]);
    if (!first) return;
    setStep(STEPS.findIndex((fields) => fields.includes(first)));
    setFocus({ field: first });
  }

  const wrongFields = (names: string[]): Problems =>
    Object.fromEntries(
      ORDER.filter((field) => names.includes(field)).map((field) => [
        field,
        words.fields[field],
      ]),
    );

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    setError(null);
    setProblems({});
    // Same rules as the server, so mistakes show without waiting for it.
    const body = { ...values, plan };
    const checked = registerRestaurantSchema.safeParse(body);
    const wrong = wrongFields(
      checked.success ? [] : checked.error.issues.map((issue) => String(issue.path[0])),
    );
    // Later steps are still empty and must not count yet.
    const soFar = STEPS.slice(0, step + 1).flat();
    if (soFar.some((field) => wrong[field])) {
      mark(Object.fromEntries(soFar.map((field) => [field, wrong[field]])));
      return;
    }
    if (step < STEPS.length - 1) {
      goTo(step + 1);
      return;
    }

    setBusy(true);
    const failure = await request("/api/auth/register", body, "/pending-approval");
    if (!failure) return;
    setBusy(false);
    if (failure.status === 409) {
      mark(
        /email/i.test(failure.text ?? "")
          ? { email: words.emailTaken }
          : { slug: words.codeTaken },
      );
    } else if (failure.status === 400 && failure.issues) {
      mark(wrongFields(Object.keys(failure.issues)));
    } else setError(commonFailure(failure, t));
  }

  const field = (name: RegisterField) => ({
    name,
    value: values[name],
    error: problems[name],
    onChange: (event: { target: { value: string } }) => change(name, event.target.value),
  });
  const legal = (page: string) => `/${page}${prefs.lang === "bn" ? "#bn" : ""}`;
  const tableCount = Number(tables);
  const fits =
    tableCount < 1
      ? undefined
      : plan === "TRIAL" && tableCount <= PLANS.TRIAL.maxTables
        ? "TRIAL"
        : planForTables(tableCount);

  return (
    <AuthShell prefs={prefs} scene="register" title={words.title} note={words.note}>
      <form ref={formRef} onSubmit={submit} noValidate className="mt-6">
        <div aria-hidden className="flex gap-1.5">
          {STEPS.map((fields, index) => (
            <span
              key={fields.join() || "plan"}
              className={`h-1.5 flex-1 rounded-full ${index <= step ? "bg-(--accent-text)" : "bg-(--border-control)"}`}
            />
          ))}
        </div>
        <h2
          ref={stepRef}
          tabIndex={-1}
          className="mb-5 mt-3 font-semibold outline-none"
        >
          {planWords.steps[step]}{" "}
          <span className="type-small ml-2 font-normal text-(--text-muted)">
            {planWords.step(step + 1)}
          </span>
        </h2>

        <div hidden={step !== 0} className="space-y-5">
          <AuthField
            {...field("restaurantName")}
            label={words.name}
            autoComplete="organization"
            maxLength={80}
          />
          <AuthField
            {...field("slug")}
            label={t.code}
            hint={words.codeHint}
            autoComplete="off"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            maxLength={48}
            onChange={(event) => {
              setCodeEdited(event.target.value !== "");
              change("slug", event.target.value.toLowerCase().replace(/\s+/g, "-"));
            }}
          />
          <AuthField
            {...field("phone")}
            label={words.phone}
            type="tel"
            autoComplete="tel"
            maxLength={24}
          />
          <AuthField
            {...field("address")}
            label={words.address}
            autoComplete="street-address"
            maxLength={200}
          />
        </div>

        <div hidden={step !== 1} className="space-y-5">
          <AuthField
            {...field("ownerName")}
            label={words.ownerName}
            autoComplete="name"
            maxLength={80}
          />
          <AuthField
            {...field("email")}
            label={t.email}
            hint={words.emailHint}
            type="email"
            autoComplete="email"
            autoCapitalize="none"
            spellCheck={false}
          />
          <PasswordField
            {...field("password")}
            lang={prefs.lang}
            hint={words.passwordHint}
            autoComplete="new-password"
            maxLength={128}
          />
        </div>

        <div hidden={step !== 2} className="space-y-5">
          <AuthField
            label={planWords.tables}
            hint={planWords.tablesHint}
            inputMode="numeric"
            autoComplete="off"
            maxLength={3}
            value={tables}
            onChange={(event) => setTables(event.target.value.replace(/\D/g, ""))}
            className="max-w-32 tabular-nums"
          />
          <PlanChoice
            lang={prefs.lang}
            label={planWords.choosePlan}
            plans={PLAN_IDS}
            value={plan}
            onChange={setPlan}
            fits={fits}
          />
          <p className="text-(--text-muted)">
            {plan === "TRIAL" ? planWords.trialNote : planWords.paidNote}
          </p>
          <p className="type-small">
            {words.agree}{" "}
            <Link href={legal("terms")} target="_blank" className="underline underline-offset-4">
              {words.terms}
            </Link>
            {words.and}
            <Link href={legal("privacy")} target="_blank" className="underline underline-offset-4">
              {words.privacy}
            </Link>
          </p>
        </div>

        {error && (
          <Notice tone="danger" className="mt-5">
            {error}
          </Notice>
        )}
        <div className="mt-5 flex gap-3">
          {step > 0 && (
            <button
              type="button"
              disabled={busy}
              onClick={() => goTo(step - 1)}
              className="ui-button shrink-0"
            >
              {planWords.back}
            </button>
          )}
          <SubmitButton busy={busy} busyLabel={words.sending}>
            {step < 2 ? planWords.next : words.submit}
          </SubmitButton>
        </div>
      </form>
      <OtherWays links={[{ href: "/login", label: words.haveAccount }]} />
    </AuthShell>
  );
}
