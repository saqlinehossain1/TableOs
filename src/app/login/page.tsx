"use client";

import { type FormEvent, useState } from "react";
import {
  AuthField,
  AuthShell,
  commonFailure,
  OtherWays,
  PasswordField,
  SubmitButton,
  useAuthRequest,
} from "@/components/auth-shell";
import { ContactLinks } from "@/components/contact-links";
import { Notice } from "@/components/ui/app-kit";
import { useStaffPrefs } from "@/components/ui/staff-header";
import { AUTH_COPY } from "@/lib/auth-copy";

export default function LoginPage() {
  const prefs = useStaffPrefs("waiter");
  const t = AUTH_COPY[prefs.lang];
  const request = useAuthRequest();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setBusy(true);
    const failure = await request("/api/auth/login", { email, password }, "/admin");
    if (!failure) return;
    setBusy(false);
    if (failure.status === 400 || failure.status === 401) setError(t.login.wrong);
    else if (failure.status === 403) setError(t.login.noRestaurant);
    else setError(commonFailure(failure, t));
  }

  return (
    <AuthShell prefs={prefs} scene="login" title={t.login.title} note={t.login.note}>
      <form onSubmit={submit} className="mt-6 space-y-5">
        <AuthField
          label={t.email}
          type="email"
          name="email"
          required
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />
        <PasswordField
          lang={prefs.lang}
          name="password"
          required
          autoComplete="current-password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
        {error && <Notice tone="danger">{error}</Notice>}
        <SubmitButton busy={busy} busyLabel={t.signingIn}>
          {t.signIn}
        </SubmitButton>
      </form>
      <div className="mt-6">
        <p>{t.login.forgot}</p>
        <ContactLinks lang={prefs.lang} />
      </div>
      <OtherWays
        links={[
          { href: "/staff-login", label: t.login.staff },
          { href: "/register", label: t.login.register },
        ]}
      />
    </AuthShell>
  );
}
