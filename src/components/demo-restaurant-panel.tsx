"use client";

import { Copy } from "lucide-react";
import { useRouter } from "next/navigation";
import { type ReactNode, useState } from "react";
import { useAdmin } from "@/components/admin-shell";
import { ConfirmSheet, Panel, useSend } from "@/components/ui/admin-parts";
import { Sheet } from "@/components/ui/app-kit";
import { BusyButton } from "@/components/ui/staff-parts";
import type { DemoDetails } from "@/lib/demo-restaurant";
import { SUPER_COPY } from "@/lib/super-copy";

const URL = "/api/super-admin/demo";

/** Adds a ready restaurant to show to a customer, and takes it away again. */
export function DemoRestaurantPanel({ demoName }: { demoName: string | null }) {
  const { lang, t, say } = useAdmin();
  const words = SUPER_COPY[lang].demo;
  const router = useRouter();
  const send = useSend();
  const [busy, setBusy] = useState<"add" | "show" | null>(null);
  const [details, setDetails] = useState<DemoDetails | null>(null);
  const [asking, setAsking] = useState(false);
  const special = { 403: t.error.signedOut, 404: words.gone, 409: words.exists };

  async function load(action: "add" | "show") {
    setBusy(action);
    const result = await send<{ demo: DemoDetails | null }>(
      action === "add" ? "POST" : "GET",
      URL,
      undefined,
      special,
    );
    setBusy(null);
    if (result.data?.demo) setDetails(result.data.demo);
    else say(result.error ?? words.gone, false);
    if (action === "add" || !result.data?.demo) router.refresh();
  }

  async function remove() {
    const result = await send("DELETE", URL, undefined, special);
    if (result.error) return result.error;
    setAsking(false);
    say(words.deleted);
    router.refresh();
    return null;
  }

  return (
    <Panel title={words.title} note={demoName ? words.ready(demoName) : words.none} className="mt-6">
      <div className="mt-3 flex flex-wrap gap-2">
        <BusyButton
          busy={busy !== null}
          spinning={busy === "add"}
          disabled={demoName !== null}
          onClick={() => load("add")}
          className={demoName ? undefined : "is-primary"}
        >
          {words.add}
        </BusyButton>
        {demoName && (
          <BusyButton
            busy={busy !== null}
            spinning={busy === "show"}
            onClick={() => load("show")}
            className="is-primary"
          >
            {words.show}
          </BusyButton>
        )}
        <button
          type="button"
          disabled={busy !== null || demoName === null}
          onClick={() => setAsking(true)}
          className="ui-button text-(--danger-text)!"
        >
          {words.delete}
        </button>
      </div>

      {details && <DetailsSheet demo={details} onClose={() => setDetails(null)} />}
      {asking && (
        <ConfirmSheet
          title={words.deleteTitle}
          yes={words.delete}
          onClose={() => setAsking(false)}
          onYes={remove}
        >
          <p>{words.deleteText}</p>
        </ConfirmSheet>
      )}
    </Panel>
  );
}

function DetailsSheet({ demo, onClose }: { demo: DemoDetails; onClose: () => void }) {
  const { lang, common } = useAdmin();
  const words = SUPER_COPY[lang].demo;
  const [copied, setCopied] = useState<string | null>(null);
  const { origin } = window.location;
  const role = (name: string) => common.roles[name as keyof typeof common.roles];
  const password = demo.ownerPassword ?? words.passwordChanged;

  const text = [
    demo.name,
    `${role("OWNER")}: ${origin}/login`,
    `${words.email}: ${demo.ownerEmail}`,
    `${words.password}: ${password}`,
    ...demo.staff.map((person) => `${person.name}, ${role(person.role)}: PIN ${person.pin ?? "-"}`),
    ...(demo.menuPath ? [`${words.menu}: ${origin}${demo.menuPath}`] : []),
  ].join("\n");

  return (
    <Sheet
      title={words.detailsTitle}
      closeLabel={common.close}
      onClose={onClose}
      footer={
        <>
          <p role="status" className="mb-2 empty:hidden">
            {copied}
          </p>
          <button
            type="button"
            className="ui-button is-primary w-full"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(text);
                setCopied(words.copied);
              } catch {
                setCopied(words.copyFailed);
              }
            }}
          >
            <Copy aria-hidden className="h-5 w-5" />
            {words.copy}
          </button>
        </>
      }
    >
      <div className="space-y-5">
        <Part title={role("OWNER")} note={words.ownerNote}>
          <dl className="mt-2 grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1">
            <dt className="text-(--text-muted)">{words.email}</dt>
            <dd className="select-all wrap-anywhere">{demo.ownerEmail}</dd>
            <dt className="text-(--text-muted)">{words.password}</dt>
            <dd className="wrap-anywhere">
              {demo.ownerPassword ? <span className="select-all">{password}</span> : password}
            </dd>
          </dl>
        </Part>
        <Part title={words.staff} note={words.staffNote}>
          <ul className="mt-2">
            {demo.staff.map((person) => (
              <li
                key={person.name}
                className="flex justify-between gap-4 border-t border-(--border-subtle) py-2 first:border-0"
              >
                <span>
                  {person.name}
                  <span className="type-small block text-(--text-muted)">{role(person.role)}</span>
                </span>
                <span className="tabular-nums">PIN {person.pin ?? "-"}</span>
              </li>
            ))}
          </ul>
        </Part>
        {demo.menuPath && (
          <Part title={words.menu} note={words.menuNote}>
            <a href={demo.menuPath} target="_blank" rel="noreferrer" className="ui-button mt-2">
              {words.openMenu}
            </a>
          </Part>
        )}
      </div>
    </Sheet>
  );
}

function Part({ title, note, children }: { title: string; note: string; children: ReactNode }) {
  return (
    <section>
      <h3 className="font-semibold">{title}</h3>
      <p className="type-small text-(--text-muted)">{note}</p>
      {children}
    </section>
  );
}
