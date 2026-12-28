"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent, type ReactNode, useState } from "react";
import { useAdmin } from "@/components/admin-shell";
import { AuthField, PasswordField } from "@/components/auth-shell";
import { PageTitle, Panel, useSend } from "@/components/ui/admin-parts";
import { Notice } from "@/components/ui/app-kit";
import { ButtonSpinner } from "@/components/ui/loaders";
import { ACCOUNT_COPY } from "@/lib/account-copy";
import { fitsBcrypt } from "@/lib/password-rules";

/** `email` is null for a visitor who may look at the admin but not change this. */
export function AccountPage({
  email,
  minPassword,
  isSuperAdmin = false,
}: {
  email: string | null;
  minPassword: number;
  isSuperAdmin?: boolean;
}) {
  const { lang } = useAdmin();
  const t = ACCOUNT_COPY[lang];
  return (
    <div className="mx-auto max-w-2xl">
      <PageTitle title={t.title} note={t.note}>
        <Link href={isSuperAdmin ? "/super-admin" : "/admin/settings"} className="ui-button">
          {isSuperAdmin ? t.backSuper : t.back}
        </Link>
      </PageTitle>
      {email === null ? (
        <Notice className="mt-5">{t.ownerOnly}</Notice>
      ) : (
        <div className="mt-5 space-y-4">
          <EmailForm email={email} />
          <PasswordForm email={email} minPassword={minPassword} />
        </div>
      )}
    </div>
  );
}

function useChange() {
  const { lang } = useAdmin();
  const t = ACCOUNT_COPY[lang];
  const send = useSend();
  return (body: { currentPassword: string; email?: string; newPassword?: string }) =>
    send<{ email: string }>("PATCH", "/api/account/credentials", body, {
      403: t.ownerOnly,
      409: t.taken,
      422: t.wrong,
      429: t.tooMany,
    });
}

function EmailForm({ email }: { email: string }) {
  const { lang, say } = useAdmin();
  const t = ACCOUNT_COPY[lang];
  const router = useRouter();
  const change = useChange();
  const [next, setNext] = useState("");
  const [current, setCurrent] = useState("");

  return (
    <ChangeForm
      title={t.email}
      note={t.now(email)}
      submitLabel={t.saveEmail}
      onSubmit={async () => {
        if (next.trim().toLowerCase() === email) return t.sameEmail;
        const result = await change({ currentPassword: current, email: next });
        if (!result.data) return result.error;
        setNext("");
        setCurrent("");
        say(t.emailSaved(result.data.email));
        router.refresh();
        return null;
      }}
    >
      <AuthField
        label={t.newEmail}
        hint={t.newEmailHint}
        type="email"
        required
        maxLength={200}
        autoComplete="email"
        autoCapitalize="none"
        spellCheck={false}
        value={next}
        onChange={(event) => setNext(event.target.value)}
      />
      <PasswordField
        lang={lang}
        label={t.current}
        required
        maxLength={128}
        autoComplete="current-password"
        value={current}
        onChange={(event) => setCurrent(event.target.value)}
      />
    </ChangeForm>
  );
}

function PasswordForm({ email, minPassword }: { email: string; minPassword: number }) {
  const { lang, say } = useAdmin();
  const t = ACCOUNT_COPY[lang];
  const change = useChange();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [again, setAgain] = useState("");

  return (
    <ChangeForm
      title={t.password}
      note={t.passwordNote}
      submitLabel={t.savePassword}
      onSubmit={async () => {
        if (next !== again) return t.different;
        if (!fitsBcrypt(next)) return t.tooLong;
        const result = await change({ currentPassword: current, newPassword: next });
        if (!result.data) return result.error;
        setCurrent("");
        setNext("");
        setAgain("");
        say(t.passwordSaved);
        return null;
      }}
    >
      {/* Password managers save the new password under this email. */}
      <input type="text" autoComplete="username" value={email} readOnly hidden />
      <PasswordField
        lang={lang}
        label={t.current}
        required
        maxLength={128}
        autoComplete="current-password"
        value={current}
        onChange={(event) => setCurrent(event.target.value)}
      />
      <PasswordField
        lang={lang}
        label={t.newPassword}
        hint={t.least(minPassword)}
        required
        minLength={minPassword}
        maxLength={128}
        autoComplete="new-password"
        value={next}
        onChange={(event) => setNext(event.target.value)}
      />
      <PasswordField
        lang={lang}
        label={t.again}
        required
        maxLength={128}
        autoComplete="new-password"
        value={again}
        onChange={(event) => setAgain(event.target.value)}
      />
    </ChangeForm>
  );
}

function ChangeForm({
  title,
  note,
  submitLabel,
  onSubmit,
  children,
}: {
  title: string;
  note: string;
  submitLabel: string;
  /** Returns what went wrong, or null. */
  onSubmit: () => Promise<string | null>;
  children: ReactNode;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError(null);
    setError(await onSubmit());
    setBusy(false);
  }

  return (
    <Panel title={title} note={note}>
      <form onSubmit={submit} className="mt-3 space-y-5">
        {children}
        {error && <Notice tone="danger">{error}</Notice>}
        <button type="submit" disabled={busy} className="ui-button is-primary">
          {busy && <ButtonSpinner />}
          {submitLabel}
        </button>
      </form>
    </Panel>
  );
}
