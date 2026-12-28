"use client";

import { Check, Eye, EyeOff, Languages } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  type PointerEvent,
  type ReactNode,
  useId,
  useRef,
  useState,
} from "react";
import eveningPhoto from "@/assets/landing/evening.jpg";
import kitchenPhoto from "@/assets/landing/kitchen.jpg";
import tablePhoto from "@/assets/landing/table.jpg";
import waiterPhoto from "@/assets/landing/waiter.jpg";
import { BrandLogo } from "@/components/brand-logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { ButtonSpinner } from "@/components/ui/loaders";
import type { useStaffPrefs } from "@/components/ui/staff-header";
import { AUTH_COPY, type AuthCopy, lockMinutes } from "@/lib/auth-copy";
import { STAFF_COPY, type StaffLang } from "@/lib/staff-copy";
import { cn } from "@/lib/utils";

const SCENES = {
  login: { photo: eveningPhoto, position: "72% 50%" },
  register: { photo: waiterPhoto, position: "38% 50%" },
  staff: { photo: kitchenPhoto, position: "28% 50%" },
  status: { photo: tablePhoto, position: "30% 50%" },
};

/** A sample order that prints once as the page opens. Decoration only. */
function SceneTicket({ lang }: { lang: StaffLang }) {
  const t = AUTH_COPY[lang].scene;
  return (
    <div aria-hidden className="auth-ticket">
      <p className="font-semibold">{t.table}</p>
      {t.lines.map((line) => (
        <p key={line}>{line}</p>
      ))}
      <p className="auth-ticket-done font-semibold">
        <Check className="h-5 w-5" />
        {t.done}
      </p>
    </div>
  );
}

/** Photo and form. Side by side on wide screens, the form over the photo on phones. */
export function AuthShell({
  prefs: { lang, switchLang },
  scene,
  title,
  note,
  children,
}: {
  prefs: ReturnType<typeof useStaffPrefs>;
  scene: keyof typeof SCENES;
  title: string;
  note?: string;
  children: ReactNode;
}) {
  const t = AUTH_COPY[lang];
  const { photo, position } = SCENES[scene];
  const panelRef = useRef<HTMLDivElement>(null);

  // The photo leans a little towards the mouse. CSS ignores it for reduced motion.
  function lean(event: PointerEvent) {
    if (event.pointerType !== "mouse") return;
    const style = panelRef.current?.style;
    style?.setProperty(
      "--lean-x",
      `${(0.5 - event.clientX / window.innerWidth) * 24}px`,
    );
    style?.setProperty(
      "--lean-y",
      `${(0.5 - event.clientY / window.innerHeight) * 16}px`,
    );
  }

  return (
    <div
      lang={lang}
      data-scene={scene}
      className="app-screen auth-shell"
      onPointerMove={lean}
    >
      <div ref={panelRef} className="auth-photo">
        <div className="auth-photo-lean">
          <Image
            src={photo}
            alt=""
            fill
            priority
            placeholder="blur"
            sizes="(min-width: 1024px) 60vw, 100vw"
            style={{ objectPosition: position }}
            className="auth-photo-image object-cover"
          />
        </div>
        <div className="auth-shade" />
        {scene !== "status" && (
          <div className="auth-scene">
            {/* The dish in this photo is the picture already. */}
            {scene !== "register" && <SceneTicket lang={lang} />}
            <p className="type-title max-w-[20ch]">{t.scene[scene]}</p>
          </div>
        )}
      </div>

      <div className="auth-side">
        <header className="auth-head">
          <Link
            href="/"
            aria-label={t.home}
            className="mr-auto inline-flex min-h-11 items-center rounded-lg"
          >
            <BrandLogo />
          </Link>
          <button
            type="button"
            onClick={switchLang}
            lang={lang === "en" ? "bn" : "en"}
            className="ui-button min-h-11! px-3!"
          >
            <Languages aria-hidden className="h-5 w-5" />
            {STAFF_COPY[lang].otherLang}
          </button>
          <ThemeToggle className="ui-button is-icon" />
        </header>
        <main className="auth-sheet">
          <h1 className="type-title">{title}</h1>
          {note && <p className="mt-1 text-(--text-muted)">{note}</p>}
          {children}
        </main>
      </div>
    </div>
  );
}

/** A labelled input. Its error takes the place of the hint and is read out with it. */
export function AuthField({
  label,
  hint,
  error,
  className,
  trailing,
  ...input
}: Omit<React.ComponentProps<"input">, "id"> & {
  label: string;
  hint?: string;
  error?: string;
  trailing?: ReactNode;
}) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="mb-1 block font-semibold">
        {label}
      </label>
      <div className="relative">
        <input
          {...input}
          id={id}
          aria-invalid={error ? true : undefined}
          aria-describedby={
            error ? `${id}-error` : hint ? `${id}-hint` : undefined
          }
          className={cn(
            "ui-input",
            error && "border-(--danger-text)!",
            trailing && "pr-13!",
            className,
          )}
        />
        {trailing}
      </div>
      {error && (
        <p id={`${id}-error`} className="type-small mt-1 text-(--danger-text)">
          {error}
        </p>
      )}
      {hint && !error && (
        <p id={`${id}-hint`} className="type-small mt-1 text-(--text-muted)">
          {hint}
        </p>
      )}
    </div>
  );
}

export function PasswordField({
  lang,
  label,
  ...field
}: { lang: StaffLang; label?: string } & Omit<
  React.ComponentProps<typeof AuthField>,
  "label" | "type" | "trailing"
>) {
  const t = AUTH_COPY[lang];
  const [visible, setVisible] = useState(false);
  const Icon = visible ? EyeOff : Eye;
  return (
    <AuthField
      {...field}
      label={label ?? t.password}
      type={visible ? "text" : "password"}
      trailing={
        <button
          type="button"
          onClick={() => setVisible(!visible)}
          aria-label={visible ? t.hidePassword : t.showPassword}
          title={visible ? t.hidePassword : t.showPassword}
          className="absolute right-0.5 top-0.5 grid h-11 w-11 place-items-center rounded-[10px]"
        >
          <Icon aria-hidden className="h-5 w-5" />
        </button>
      }
    />
  );
}

export function SubmitButton({
  busy,
  busyLabel,
  children,
}: {
  busy: boolean;
  busyLabel: string;
  children: ReactNode;
}) {
  return (
    <button
      type="submit"
      disabled={busy}
      className="ui-button is-primary w-full"
    >
      {busy && <ButtonSpinner />}
      {busy ? busyLabel : children}
    </button>
  );
}

/** The other ways in, below the form. */
export function OtherWays({
  links,
}: {
  links: { href: string; label: string }[];
}) {
  return (
    <div className="mt-6 flex flex-wrap gap-3 border-t border-(--border-subtle) pt-6 *:flex-[1_1_12rem]">
      {links.map((link) => (
        <Link key={link.href} href={link.href} className="ui-button">
          {link.label}
        </Link>
      ))}
    </div>
  );
}

export type AuthFailure = {
  status: number;
  text?: string;
  issues?: Record<string, string[]>;
};

/** Sends the form and opens the right screen. Resolves only when it failed. */
export function useAuthRequest() {
  const router = useRouter();
  return async function request(
    url: string,
    body: Record<string, string>,
    fallback: string,
    onDone?: () => void,
  ): Promise<AuthFailure | null> {
    let status = 0;
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      status = res.status;
      const data = await res.json();
      if (!res.ok) return { status, text: data.error, issues: data.issues };
      onDone?.();
      router.push(data.redirectTo || fallback);
      router.refresh();
      return null;
    } catch {
      // status 0 means the request never reached the server.
      return { status: status === 0 ? 0 : 500 };
    }
  };
}

/** Failures that mean the same on every form. */
export function commonFailure(
  { status, text }: AuthFailure,
  t: AuthCopy,
): string {
  if (status === 0) return t.offline;
  if (status === 429) return t.tooMany(lockMinutes(text));
  return t.server;
}
