"use client";

import { Delete } from "lucide-react";
import { useRouter } from "next/navigation";
import { type FormEvent, useEffect, useRef, useState } from "react";
import {
  AuthField,
  AuthShell,
  commonFailure,
  OtherWays,
  SubmitButton,
  useAuthRequest,
} from "@/components/auth-shell";
import { Notice } from "@/components/ui/app-kit";
import { useStaffPrefs } from "@/components/ui/staff-header";
import { AUTH_COPY } from "@/lib/auth-copy";

/** `device` is what this phone is linked to, or null when it is not linked. */
export function StaffPinLogin({
  device,
}: {
  device: { restaurantName: string; staffName: string | null } | null;
}) {
  const prefs = useStaffPrefs("waiter");
  const t = AUTH_COPY[prefs.lang];

  return (
    <AuthShell
      prefs={prefs}
      scene="staff"
      title={device?.staffName ? t.pin.hello(device.staffName) : t.pin.title}
      note={device ? device.restaurantName : t.pin.note}
    >
      {device ? (
        <PinForm lang={prefs.lang} />
      ) : (
        <div className="mt-6">
          <p className="font-semibold">{t.pin.notLinked}</p>
          <ol className="mt-3 list-decimal space-y-2 pl-6">
            {t.pin.linkSteps.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
        </div>
      )}
      <OtherWays links={[{ href: "/login", label: t.pin.owner }]} />
    </AuthShell>
  );
}

function PinForm({ lang }: { lang: ReturnType<typeof useStaffPrefs>["lang"] }) {
  const t = AUTH_COPY[lang];
  const request = useAuthRequest();
  const router = useRouter();
  const pinRef = useRef<HTMLInputElement>(null);
  const sending = useRef(false);
  const [pin, setPin] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => pinRef.current?.focus(), []);

  function changePin(next: string) {
    const digits = next.replace(/\D/g, "").slice(0, 4);
    setPin(digits);
    setError(null);
    // The fourth digit signs in, so nobody has to reach for the button.
    if (digits.length === 4 && digits !== pin) void signIn(digits);
  }

  async function signIn(digits: string) {
    if (sending.current) return;
    sending.current = true;
    setError(null);
    setBusy(true);
    const failure = await request("/api/auth/staff-login", { pin: digits }, "/staff");
    if (!failure) return;
    sending.current = false;
    setBusy(false);
    if (failure.status === 400 || failure.status === 401) {
      setPin("");
      setError(t.pin.wrong);
      pinRef.current?.focus();
    } else if (failure.status === 409) router.refresh();
    else if (failure.status === 403) setError(t.pin.closed);
    else setError(commonFailure(failure, t));
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    if (pin.length === 4) {
      void signIn(pin);
      return;
    }
    setError(t.pin.short);
    pinRef.current?.focus();
  }

  const digit = (value: string) => (
    <button
      key={value}
      type="button"
      disabled={busy}
      onClick={() => changePin(pin + value)}
      className="ui-button min-h-14! tabular-nums"
    >
      {value}
    </button>
  );

  return (
    <form onSubmit={submit} className="mt-6 space-y-5">
      <div>
        {/* inputMode none: a real keyboard works, the phone's own stays closed. */}
        <AuthField
          ref={pinRef}
          label={t.pin.pin}
          type="password"
          inputMode="none"
          autoComplete="off"
          readOnly={busy}
          value={pin}
          onChange={(event) => changePin(event.target.value)}
          className="text-center text-(length:--type-title)! leading-none tracking-[0.5em]"
        />
        <p role="status" className="sr-only">
          {pin && t.pin.digits(pin.length)}
        </p>
        <div className="mt-3 grid grid-cols-3 gap-2">
          {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map(digit)}
          <button
            type="button"
            disabled={busy}
            onClick={() => changePin("")}
            className="ui-button min-h-14! px-2!"
          >
            {t.pin.clear}
          </button>
          {digit("0")}
          <button
            type="button"
            disabled={busy}
            onClick={() => changePin(pin.slice(0, -1))}
            aria-label={t.pin.deleteDigit}
            title={t.pin.deleteDigit}
            className="ui-button min-h-14!"
          >
            <Delete aria-hidden className="h-5 w-5" />
          </button>
        </div>
      </div>
      {error && <Notice tone="danger">{error}</Notice>}
      <SubmitButton busy={busy} busyLabel={t.signingIn}>
        {t.signIn}
      </SubmitButton>
      <p className="type-small text-(--text-muted)">{t.pin.forgot}</p>
    </form>
  );
}
