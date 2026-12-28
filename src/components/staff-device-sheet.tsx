"use client";

import { Copy, QrCode } from "lucide-react";
import QRCode from "qrcode";
import { useCallback, useEffect, useRef, useState } from "react";
import { useAdmin } from "@/components/admin-shell";
import { useSend } from "@/components/ui/admin-parts";
import { Notice, Sheet } from "@/components/ui/app-kit";
import { BusyButton } from "@/components/ui/staff-parts";
import { formatWhen } from "@/lib/admin-copy";
import type { StaffDeviceItem } from "@/lib/staff-device";

const CODE_LIFE_MS = 15 * 60 * 1000;
const CHECK_MS = 3_000;

/** The linked phones of one person, or the shared tablets when `person` is null. */
export function StaffDeviceSheet({
  person,
  devices,
  onDevices,
  onClose,
}: {
  person: { id: string; name: string } | null;
  devices: StaffDeviceItem[];
  onDevices: (devices: StaffDeviceItem[]) => void;
  onClose: () => void;
}) {
  const { t, common, lang } = useAdmin();
  const words = t.staff.device;
  const send = useSend();
  const staffId = person?.id ?? null;
  const own = devices.filter((device) => device.staffId === staffId);

  const [link, setLink] = useState<{ url: string; picture: string } | null>(null);
  const [making, setMaking] = useState(false);
  const [copied, setCopied] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [asking, setAsking] = useState<string | null>(null);
  const [removing, setRemoving] = useState(false);
  const known = useRef(new Set(own.map((device) => device.id)));
  const started = useRef(false);

  async function makeCode() {
    setMaking(true);
    setError(null);
    setDone(false);
    setCopied(false);
    const result = await send<{ code: string }>("POST", "/api/admin/staff-devices", {
      staffId,
    });
    if (result.data) {
      const url = `${window.location.origin}/link-phone#${result.data.code}`;
      const picture = await QRCode.toDataURL(url, {
        width: 480,
        margin: 2,
        color: { dark: "#18181B", light: "#FFFFFF" },
      }).catch(() => "");
      setLink({ url, picture });
    } else setError(result.error);
    setMaking(false);
  }

  // Nobody has a phone yet, so the code is the only reason to be here.
  useEffect(() => {
    if (started.current || own.length > 0) return;
    started.current = true;
    void makeCode();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const check = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/staff-devices", { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as { devices: StaffDeviceItem[] };
      const fresh = data.devices.filter(
        (device) => device.staffId === staffId && !known.current.has(device.id),
      );
      if (fresh.length === 0) return;
      for (const device of fresh) known.current.add(device.id);
      onDevices(data.devices);
      setLink(null);
      setDone(true);
    } catch {
      // No connection: the next check tries again.
    }
  }, [staffId, onDevices]);

  useEffect(() => {
    if (!link) return;
    const timer = setInterval(check, CHECK_MS);
    const end = setTimeout(() => {
      setLink(null);
      setError(words.expired);
    }, CODE_LIFE_MS);
    return () => {
      clearInterval(timer);
      clearTimeout(end);
    };
  }, [link, check, words.expired]);

  async function remove(id: string) {
    setRemoving(true);
    setError(null);
    const result = await send<{ ok: true }>("DELETE", `/api/admin/staff-devices/${id}`);
    setRemoving(false);
    if (!result.data) {
      setError(result.error);
      return;
    }
    setAsking(null);
    setDone(false);
    onDevices(devices.filter((device) => device.id !== id));
  }

  return (
    <Sheet
      title={person ? words.title(person.name) : words.sharedTitle}
      closeLabel={common.close}
      onClose={onClose}
    >
      <div className="space-y-5">
        {done && <Notice tone="ok">{words.linked}</Notice>}
        {error && <Notice tone="danger">{error}</Notice>}

        {own.length > 0 && (
          <ul className="overflow-hidden rounded-[14px] border border-(--border-subtle)">
            {own.map((device) => (
              <li
                key={device.id}
                className="border-t border-(--border-subtle) p-4 first:border-0"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p>{device.label || words.unnamed}</p>
                    <p className="type-small text-(--text-muted)">
                      {device.lastUsedAt
                        ? words.lastUsed(formatWhen(device.lastUsedAt, lang))
                        : words.neverUsed}
                    </p>
                  </div>
                  {asking !== device.id && (
                    <button
                      type="button"
                      onClick={() => setAsking(device.id)}
                      className="ui-button"
                    >
                      {words.remove}
                    </button>
                  )}
                </div>
                {asking === device.id && (
                  <div role="alert" className="mt-3">
                    <p>{words.removeText}</p>
                    <div className="mt-3 flex flex-wrap gap-2 *:flex-1">
                      <button
                        type="button"
                        autoFocus
                        onClick={() => setAsking(null)}
                        className="ui-button"
                      >
                        {common.cancel}
                      </button>
                      <BusyButton
                        busy={removing}
                        className="is-danger"
                        onClick={() => remove(device.id)}
                      >
                        {words.remove}
                      </BusyButton>
                    </div>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}

        {link ? (
          <div>
            <p>{person ? words.scan(person.name) : words.scanShared}</p>
            {link.picture && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={link.picture}
                alt={words.qrAlt}
                width={240}
                height={240}
                className="mx-auto mt-4 rounded-[14px] bg-white"
              />
            )}
            <p className="type-small mt-3 text-(--text-muted)">{words.once}</p>
            <button
              type="button"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(link.url);
                  setCopied(true);
                } catch {
                  setError(words.copyFailed);
                }
              }}
              className="ui-button mt-3 w-full"
            >
              <Copy aria-hidden className="h-5 w-5" />
              <span aria-live="polite">{copied ? words.copied : words.copy}</span>
            </button>
          </div>
        ) : (
          <BusyButton
            busy={making}
            className={own.length > 0 ? "w-full" : "is-primary w-full"}
            onClick={makeCode}
          >
            {!making && <QrCode aria-hidden className="h-5 w-5" />}
            {own.length > 0 ? words.another : words.show}
          </BusyButton>
        )}
        {!person && (
          <p className="type-small text-(--text-muted)">{words.sharedHint}</p>
        )}
      </div>
    </Sheet>
  );
}
