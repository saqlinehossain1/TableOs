"use client";

import { Eye, EyeOff } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useState } from "react";
import type { AdminRestaurantInfo } from "@/components/admin-dashboard";
import { ActionBar, useAdmin } from "@/components/admin-shell";
import { ConfirmSheet, Field, PageTitle, Panel, useSend } from "@/components/ui/admin-parts";
import { Notice } from "@/components/ui/app-kit";
import { ButtonSpinner } from "@/components/ui/loaders";
import { ACCOUNT_COPY } from "@/lib/account-copy";
import { loadImage, readAsDataUrl } from "@/lib/image-files";
import { readableInk } from "@/lib/money";
import { PLAN_COPY } from "@/lib/plan-copy";
import { cn } from "@/lib/utils";

const COLORS = ["#2F5D46", "#EA580C", "#16A34A", "#D97706", "#4F46E5"];
const LOGO_TYPES = ["image/png", "image/svg+xml", "image/webp", "image/jpeg"];
const LOGO_BYTES = 819_200;
const LOGO_PIXELS = 1024;

const cleanCode = (value: string) =>
  value.toLowerCase().replace(/[^a-z0-9-]/g, "-").replace(/-+/g, "-");

const toForm = (restaurant: AdminRestaurantInfo) => ({
  code: restaurant.slug,
  logoUrl: restaurant.logoUrl ?? "",
  color: restaurant.accentColor,
  wifiName: restaurant.wifiSsid ?? "",
  wifiPassword: restaurant.wifiPassword ?? "",
  vat: String(Number(restaurant.vatPercent)),
  google: restaurant.googleReviewUrl ?? "",
});

/** Removes scripts from an SVG, since it is shown inside the app. */
async function safeSvg(file: File): Promise<string> {
  const clean = (await file.text())
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, "")
    .replace(/<foreignObject[\s\S]*?>[\s\S]*?<\/foreignObject>/gi, "")
    .replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, "")
    .replace(/javascript:/gi, "");
  let binary = "";
  for (const byte of new TextEncoder().encode(clean)) binary += String.fromCharCode(byte);
  return `data:image/svg+xml;base64,${btoa(binary)}`;
}

export function RestaurantSettings({
  initialRestaurant,
}: {
  initialRestaurant: AdminRestaurantInfo;
}) {
  const { lang, t, say, myRole } = useAdmin();
  const words = t.settings;
  const router = useRouter();
  const send = useSend();
  const formId = useId();
  const [saved, setSaved] = useState(() => toForm(initialRestaurant));
  const [form, setForm] = useState(saved);
  const [busy, setBusy] = useState(false);
  const [askCode, setAskCode] = useState(false);
  const [logoError, setLogoError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const set = (patch: Partial<typeof form>) => setForm((old) => ({ ...old, ...patch }));

  const isOwner = myRole === "OWNER";
  const code = form.code.replace(/^-|-$/g, "");
  const codeChanged = code !== saved.code;
  const dirty = JSON.stringify(form) !== JSON.stringify(saved);

  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  async function save(): Promise<string | null> {
    setBusy(true);
    const result = await send<{ restaurant: AdminRestaurantInfo }>(
      "PATCH",
      "/api/admin/restaurant",
      {
        slug: codeChanged ? code : undefined,
        wifiSsid: form.wifiName.trim() || null,
        wifiPassword: form.wifiPassword.trim() || null,
        googleReviewUrl: form.google.trim() || null,
        accentColor: form.color,
        logoUrl: form.logoUrl || null,
        vatPercent: Number(form.vat) || 0,
      },
      { 409: words.codeTaken },
    );
    setBusy(false);
    if (!result.data) return result.error;
    const next = toForm(result.data.restaurant);
    setSaved(next);
    setForm(next);
    setAskCode(false);
    say(words.saved);
    router.refresh();
    return null;
  }

  async function pickLogo(file: File) {
    setLogoError(null);
    if (!LOGO_TYPES.includes(file.type)) return setLogoError(words.logoType);
    if (file.size > LOGO_BYTES) return setLogoError(words.logoSize);
    try {
      if (file.type === "image/svg+xml") return set({ logoUrl: await safeSvg(file) });
      const logoUrl = await readAsDataUrl(file);
      const { naturalWidth: width, naturalHeight: height } = await loadImage(logoUrl);
      if (width !== height || width > LOGO_PIXELS) {
        return setLogoError(words.logoShape(width, height));
      }
      set({ logoUrl });
    } catch {
      setLogoError(words.logoFailed);
    }
  }

  return (
    <div className="mx-auto max-w-3xl">
      <PageTitle title={t.nav.settings} />
      <form
        id={formId}
        className="mt-5 space-y-4"
        onSubmit={async (event) => {
          event.preventDefault();
          if (busy || !dirty) return;
          if (codeChanged) return setAskCode(true);
          const failed = await save();
          if (failed) say(failed, false);
        }}
      >
        <Panel title={words.restaurant}>
          <div className="mt-3 space-y-6">
            <div>
              <Field label={words.code} hint={isOwner ? words.codeHint : words.codeOwner}>
                <input
                  readOnly={!isOwner}
                  required
                  minLength={3}
                  maxLength={48}
                  autoCapitalize="none"
                  autoComplete="off"
                  spellCheck={false}
                  value={form.code}
                  onChange={(event) => set({ code: cleanCode(event.target.value) })}
                  className="ui-input"
                />
              </Field>
              {codeChanged && (
                <Notice tone="warn" className="mt-3">
                  {words.codeWarn}
                </Notice>
              )}
            </div>

            <div>
              <p className="mb-1 font-semibold">{words.logo}</p>
              <div className="flex flex-wrap items-center gap-3">
                {form.logoUrl && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={form.logoUrl}
                    alt=""
                    className="h-16 w-16 rounded-[10px] border border-(--border-subtle) object-contain p-1"
                  />
                )}
                <label className="ui-button cursor-pointer has-focus-visible:outline-2 has-focus-visible:outline-offset-2">
                  {form.logoUrl ? words.changeLogo : words.chooseLogo}
                  <input
                    type="file"
                    accept={LOGO_TYPES.join()}
                    className="sr-only"
                    onChange={(event) => {
                      const file = event.target.files?.[0];
                      event.target.value = "";
                      if (file) void pickLogo(file);
                    }}
                  />
                </label>
                {form.logoUrl && (
                  <button
                    type="button"
                    onClick={() => set({ logoUrl: "" })}
                    className="ui-button"
                  >
                    {t.remove}
                  </button>
                )}
              </div>
              <p className="type-small mt-1 text-(--text-muted)">{words.logoHint}</p>
              {logoError && (
                <Notice tone="danger" className="mt-3">
                  {logoError}
                </Notice>
              )}
            </div>

            <div role="group" aria-label={words.color}>
              <p className="font-semibold">{words.color}</p>
              <p className="type-small text-(--text-muted)">{words.colorHint}</p>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                {COLORS.map((hex, index) => {
                  const chosen = form.color.toUpperCase() === hex;
                  return (
                    <button
                      key={hex}
                      type="button"
                      aria-label={words.colors[index]}
                      title={words.colors[index]}
                      aria-pressed={chosen}
                      onClick={() => set({ color: hex })}
                      style={{ backgroundColor: hex }}
                      className={cn(
                        "h-11 w-11 rounded-full border border-(--border-control)",
                        chosen && "ring-2 ring-(--text-primary) ring-offset-3 ring-offset-(--surface)",
                      )}
                    />
                  );
                })}
                <label className="flex min-h-11 items-center gap-2 pl-1">
                  <input
                    type="color"
                    value={form.color}
                    onChange={(event) => set({ color: event.target.value })}
                    className="h-11 w-14 cursor-pointer rounded-[10px] border border-(--border-control) bg-(--surface) p-1"
                  />
                  {words.ownColor}
                </label>
              </div>
              <span
                className="mt-3 inline-flex min-h-12 items-center rounded-[10px] px-4 font-semibold"
                style={{ backgroundColor: form.color, color: readableInk(form.color) }}
              >
                {words.sample}
              </span>
            </div>
          </div>
        </Panel>

        <Panel title={words.wifi} note={words.wifiHint}>
          <div className="mt-3 grid gap-4 sm:grid-cols-2">
            <Field label={words.wifiName}>
              <input
                maxLength={64}
                autoComplete="off"
                value={form.wifiName}
                onChange={(event) => set({ wifiName: event.target.value })}
                className="ui-input"
              />
            </Field>
            <Field label={words.wifiPassword}>
              <span className="relative block">
                <input
                  type={showPassword ? "text" : "password"}
                  maxLength={100}
                  autoComplete="new-password"
                  value={form.wifiPassword}
                  onChange={(event) => set({ wifiPassword: event.target.value })}
                  className="ui-input pr-13!"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? words.hidePassword : words.showPassword}
                  className="absolute right-0.5 top-0.5 grid h-11 w-11 place-items-center rounded-lg"
                >
                  {showPassword ? (
                    <EyeOff aria-hidden className="h-5 w-5" />
                  ) : (
                    <Eye aria-hidden className="h-5 w-5" />
                  )}
                </button>
              </span>
            </Field>
          </div>
        </Panel>

        <Panel title={words.bill}>
          <div className="mt-3 grid gap-4 sm:grid-cols-[9rem_minmax(0,1fr)]">
            <Field label={words.vat}>
              <input
                type="number"
                inputMode="decimal"
                min={0}
                max={100}
                step="any"
                value={form.vat}
                onChange={(event) => set({ vat: event.target.value })}
                className="ui-input tabular-nums"
              />
            </Field>
            <Field label={words.google} hint={words.googleHint}>
              <input
                type="url"
                value={form.google}
                onChange={(event) => set({ google: event.target.value })}
                placeholder="https://"
                className="ui-input"
              />
            </Field>
          </div>
        </Panel>

        <Panel title={words.plan}>
          <p>
            {words.planLine(
              words.plans[initialRestaurant.subscriptionPlan],
              initialRestaurant.maxTables,
            )}
          </p>
          <Link href="/admin/plan" className="ui-button mt-3">
            {PLAN_COPY[lang].title}
          </Link>
        </Panel>

        {isOwner && (
          <Panel title={ACCOUNT_COPY[lang].title} note={ACCOUNT_COPY[lang].note}>
            <Link href="/admin/account" className="ui-button mt-3">
              {ACCOUNT_COPY[lang].open}
            </Link>
          </Panel>
        )}
      </form>

      {dirty && (
        <ActionBar className="max-w-3xl items-center justify-between">
          <p role="status" className="min-w-0 flex-[1_1_12rem]">
            {t.unsaved}
          </p>
          <div className="flex flex-1 gap-2 *:flex-1 sm:flex-none">
            <button
              type="button"
              disabled={busy}
              onClick={() => {
                setForm(saved);
                setLogoError(null);
              }}
              className="ui-button px-3!"
            >
              {words.undo}
            </button>
            <button
              type="submit"
              form={formId}
              disabled={busy}
              className="ui-button is-primary px-3!"
            >
              {busy && <ButtonSpinner />}
              {t.save}
            </button>
          </div>
        </ActionBar>
      )}

      {askCode && (
        <ConfirmSheet
          title={words.codeTitle}
          yes={words.codeYes}
          onYes={save}
          onClose={() => setAskCode(false)}
        >
          <p>{words.codeText(code)}</p>
        </ConfirmSheet>
      )}
    </div>
  );
}
