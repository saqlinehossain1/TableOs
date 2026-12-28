"use client";

import { useEffect, useState } from "react";
import {
  AuthShell,
  commonFailure,
  SubmitButton,
  useAuthRequest,
} from "@/components/auth-shell";
import { Notice } from "@/components/ui/app-kit";
import { useStaffPrefs } from "@/components/ui/staff-header";
import { AUTH_COPY } from "@/lib/auth-copy";

// The code sits after the # so it never reaches a server log.
const readCode = () => window.location.hash.slice(1);

export default function LinkPhonePage() {
  const prefs = useStaffPrefs("waiter");
  const t = AUTH_COPY[prefs.lang];
  const request = useAuthRequest();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [hasCode, setHasCode] = useState(true);

  useEffect(() => setHasCode(Boolean(readCode())), []);

  return (
    <AuthShell prefs={prefs} scene="staff" title={t.link.title} note={t.link.note}>
      {hasCode ? (
        <form
          className="mt-6 space-y-5"
          onSubmit={async (event) => {
            event.preventDefault();
            setError(null);
            setBusy(true);
            const failure = await request(
              "/api/auth/staff-device",
              { code: readCode() },
              "/staff-login",
            );
            if (!failure) return;
            setBusy(false);
            setError(
              failure.status === 400 || failure.status === 410
                ? t.link.old
                : commonFailure(failure, t),
            );
          }}
        >
          {error && <Notice tone="danger">{error}</Notice>}
          <SubmitButton busy={busy} busyLabel={t.link.busy}>
            {t.link.submit}
          </SubmitButton>
          <p className="type-small text-(--text-muted)">{t.link.browser}</p>
        </form>
      ) : (
        <Notice className="mt-6">{t.link.noCode}</Notice>
      )}
    </AuthShell>
  );
}
