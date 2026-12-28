"use client";

import { Download, ExternalLink, Plus, Printer } from "lucide-react";
import QRCode from "qrcode";
import { useEffect, useRef, useState } from "react";
import type { AdminRestaurantInfo } from "@/components/admin-dashboard";
import { useAdmin } from "@/components/admin-shell";
import { FloorCanvas } from "@/components/floor-canvas";
import { PartBar, RoomTools } from "@/components/room-editor";
import { QrPicture, TableSheet } from "@/components/table-sheet";
import {
  ConfirmSheet,
  PageTitle,
  useSend,
} from "@/components/ui/admin-parts";
import { Choices } from "@/components/ui/app-kit";
import { ADMIN_COPY } from "@/lib/admin-copy";
import { DEFAULT_FLOOR_LAYOUT, type FloorLayoutData } from "@/lib/floor-layout";
import { cn } from "@/lib/utils";

export type TableDTO = {
  id: string;
  tableLabel: string;
  capacity: number;
  qrToken: string;
  posX: number;
  posY: number;
  tableType: "REGULAR" | "VIP";
  shape: "SQUARE" | "ROUND" | "RECTANGLE";
  isReserved: boolean;
  isActive: boolean;
};

type Open =
  | { sheet: "new" | "resetRoom" }
  | { sheet: "edit" | "newQr" | "delete"; id: string };

/** Wait after the last arrow key before saving, so ten presses are one request. */
const KEY_SAVE_MS = 600;

export function TableManager({
  restaurant,
  initialTables,
  initialFloorLayout = DEFAULT_FLOOR_LAYOUT,
}: {
  restaurant: AdminRestaurantInfo;
  initialTables: TableDTO[];
  initialFloorLayout?: FloorLayoutData;
}) {
  const { t, say, myRole } = useAdmin();
  const words = t.tables;
  const send = useSend();
  const [tables, setTables] = useState(initialTables);
  const [view, setView] = useState<"plan" | "qr">("plan");
  const [editingRoom, setEditingRoom] = useState(false);
  const [selectedPart, setSelectedPart] = useState<string | null>(null);
  const [open, setOpen] = useState<Open | null>(null);
  const codes = useQrCodes(tables, restaurant.slug);
  const { layout, showLayout, saveLayout } = useFloorLayout(initialFloorLayout);
  const { moveTable, saveTablePlace } = useTablePlaces(tables, setTables);

  const full =
    tables.filter((table) => table.isActive).length >= restaurant.maxTables;
  const current = open && "id" in open ? tables.find((table) => table.id === open.id) : null;
  const menuUrl = (table: TableDTO) => `/m/${restaurant.slug}/${table.qrToken}`;
  const replace = (changed: TableDTO[]) =>
    setTables((all) =>
      all.map((table) => {
        const next = changed.find((item) => item.id === table.id);
        // The plan on screen knows the newest place, a reply may be older.
        return next ? { ...next, posX: table.posX, posY: table.posY } : table;
      }),
    );

  function download(table: TableDTO) {
    const link = document.createElement("a");
    link.href = codes[table.qrToken];
    link.download = `${restaurant.slug}-${table.tableLabel.toLowerCase().replace(/\s+/g, "-")}.png`;
    link.click();
  }

  return (
    <>
      <PageTitle title={t.nav.tables} note={words.count(tables.length, restaurant.maxTables)}>
        {view === "qr" && tables.length > 0 && (
          <button
            type="button"
            disabled={tables.some((table) => !codes[table.qrToken])}
            onClick={() => window.print()}
            className="ui-button"
          >
            <Printer aria-hidden className="h-5 w-5" />
            {words.print}
          </button>
        )}
        <button
          type="button"
          disabled={full}
          onClick={() => setOpen({ sheet: "new" })}
          className="ui-button is-primary"
        >
          <Plus aria-hidden className="h-5 w-5" />
          {words.add}
        </button>
      </PageTitle>
      {full && <p className="mt-2 print:hidden">{words.full}</p>}

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Choices
          label={words.view}
          value={view}
          onChange={(next) => {
            setView(next);
            setEditingRoom(false);
            setSelectedPart(null);
          }}
          options={[
            { id: "plan", label: words.plan },
            { id: "qr", label: words.qr },
          ]}
        />
        {view === "plan" && (
          <button
            type="button"
            aria-expanded={editingRoom}
            onClick={() => {
              setEditingRoom(!editingRoom);
              setSelectedPart(null);
            }}
            className="ui-button"
          >
            {editingRoom ? words.roomDone : words.room}
          </button>
        )}
      </div>

      {tables.length === 0 && <p className="mt-5">{words.empty}</p>}

      {view === "plan" && (
        <div className="mt-4 print:hidden">
          {editingRoom && (
            <RoomTools
              layout={layout}
              onSave={(next) => void saveLayout(next)}
              onSelect={setSelectedPart}
              onReset={() => setOpen({ sheet: "resetRoom" })}
            />
          )}
          <p className={cn("type-small mb-2 text-(--text-muted)", editingRoom && "mt-4")}>
            {editingRoom ? words.roomHint : tables.length > 0 && words.planHint}{" "}
            <span className="md:hidden">{words.swipeHint}</span>
          </p>
          <FloorCanvas
            tables={tables}
            layout={layout}
            editingRoom={editingRoom}
            selectedPart={selectedPart}
            onMoveTable={moveTable}
            onDropTable={saveTablePlace}
            onOpenTable={(table) => setOpen({ sheet: "edit", id: table.id })}
            onSelectPart={setSelectedPart}
            onChangeLayout={showLayout}
            onDropLayout={(soon) => void saveLayout(undefined, soon)}
          />
          {editingRoom && selectedPart && (
            <PartBar
              key={selectedPart}
              layout={layout}
              selected={selectedPart}
              onChange={showLayout}
              onSave={(next) => void saveLayout(next)}
              onClose={() => setSelectedPart(null)}
            />
          )}
        </div>
      )}

      {view === "qr" && (
        <ul className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3 print:mt-0 print:grid-cols-2">
          {tables.map((table) => (
            <li
              key={table.id}
              className={cn(
                "flex min-w-0 break-inside-avoid flex-col items-center rounded-[14px] border border-(--border-subtle) bg-(--surface) p-4 text-center leading-snug",
                !table.isActive && "print:hidden",
              )}
            >
              <p className="hidden print:block">{restaurant.name}</p>
              <h2 className="font-semibold">{table.tableLabel}</h2>
              <p className="type-small text-(--text-muted) print:hidden">
                {words.seats(table.capacity)}
                {!table.isActive && `, ${words.off}`}
              </p>
              <QrPicture
                code={codes[table.qrToken]}
                name={table.tableLabel}
                className="my-3 h-44 w-44"
              />
              {/* Guests read the printed card, so it carries both languages. */}
              <p className="hidden print:block">{ADMIN_COPY.bn.tables.scan}</p>
              <p className="type-small hidden print:block">{ADMIN_COPY.en.tables.scan}</p>
              <div className="mt-auto flex w-full flex-wrap gap-2 *:flex-1 print:hidden">
                <button
                  type="button"
                  onClick={() => setOpen({ sheet: "edit", id: table.id })}
                  className="ui-button px-3!"
                >
                  {t.edit}
                  <span className="sr-only">, {table.tableLabel}</span>
                </button>
                <button
                  type="button"
                  disabled={!codes[table.qrToken]}
                  onClick={() => download(table)}
                  aria-label={`${words.download}, ${table.tableLabel}`}
                  title={words.download}
                  className="ui-button px-3!"
                >
                  <Download aria-hidden className="h-5 w-5" />
                </button>
                <a
                  href={menuUrl(table)}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={`${words.openMenu}, ${table.tableLabel}`}
                  title={words.openMenu}
                  className="ui-button px-3!"
                >
                  <ExternalLink aria-hidden className="h-5 w-5" />
                </a>
              </div>
            </li>
          ))}
        </ul>
      )}

      {(open?.sheet === "new" || (open?.sheet === "edit" && current)) && (
        <TableSheet
          key={current?.id ?? "new"}
          table={current ?? null}
          others={tables.filter((table) => table.id !== current?.id)}
          menuUrl={current ? menuUrl(current) : ""}
          qrCode={current ? codes[current.qrToken] : undefined}
          onDownload={() => current && download(current)}
          onClose={() => setOpen(null)}
          onNewQr={() => current && setOpen({ sheet: "newQr", id: current.id })}
          onDelete={
            myRole === "OWNER" && current
              ? () => setOpen({ sheet: "delete", id: current.id })
              : undefined
          }
          onSaved={(table, isNew) => {
            if (isNew) setTables((all) => [...all, table]);
            else replace([table]);
            setOpen(null);
            say(isNew ? words.added(table.tableLabel) : words.saved(table.tableLabel));
          }}
          onSwapped={(changed, text, ok) => {
            replace(changed);
            setOpen(null);
            say(text, ok);
          }}
        />
      )}
      {open?.sheet === "newQr" && current && (
        <ConfirmSheet
          title={words.newQrTitle(current.tableLabel)}
          yes={words.newQr}
          onClose={() => setOpen({ sheet: "edit", id: current.id })}
          onYes={async () => {
            const result = await send<{ table: TableDTO }>(
              "PATCH",
              `/api/admin/tables/${current.id}`,
              { regenerateQr: true },
            );
            if (!result.data) return result.error;
            replace([result.data.table]);
            setOpen(null);
            setView("qr");
            say(words.newQrDone(current.tableLabel));
            return null;
          }}
        >
          <p>{words.newQrText}</p>
        </ConfirmSheet>
      )}
      {open?.sheet === "delete" && current && (
        <ConfirmSheet
          title={words.deleteTitle(current.tableLabel)}
          yes={words.deleteYes}
          onClose={() => setOpen({ sheet: "edit", id: current.id })}
          onYes={async () => {
            const result = await send(
              "DELETE",
              `/api/admin/tables/${current.id}`,
              undefined,
              { 409: words.deleteUsed },
            );
            if (!result.data) return result.error ?? null;
            setTables((all) => all.filter((table) => table.id !== current.id));
            setOpen(null);
            say(words.deleted(current.tableLabel));
            return null;
          }}
          other={
            current.isActive
              ? {
                  label: words.turnOff,
                  onClick: async () => {
                    const result = await send<{ table: TableDTO }>(
                      "PATCH",
                      `/api/admin/tables/${current.id}`,
                      { isActive: false },
                      { 409: words.busy },
                    );
                    if (!result.data) return result.error;
                    replace([result.data.table]);
                    setOpen(null);
                    say(words.turnedOff(current.tableLabel));
                    return null;
                  },
                }
              : undefined
          }
        >
          <p>{words.deleteText}</p>
          {current.isActive && <p>{words.deleteInstead}</p>}
        </ConfirmSheet>
      )}
      {open?.sheet === "resetRoom" && (
        <ConfirmSheet
          title={words.roomResetTitle}
          yes={words.roomReset}
          onClose={() => setOpen(null)}
          onYes={async () => {
            setSelectedPart(null);
            await saveLayout(DEFAULT_FLOOR_LAYOUT);
            setOpen(null);
            return null;
          }}
        >
          <p>{words.roomResetText}</p>
        </ConfirmSheet>
      )}
    </>
  );
}

/** QR pictures by token. Only new tokens are drawn, so moving a table costs nothing. */
function useQrCodes(tables: TableDTO[], slug: string): Record<string, string> {
  const [codes, setCodes] = useState<Record<string, string>>({});
  const made = useRef(new Set<string>());
  const tokens = tables.map((table) => table.qrToken).join();

  useEffect(() => {
    for (const token of tokens.split(",")) {
      if (!token || made.current.has(token)) continue;
      made.current.add(token);
      QRCode.toDataURL(`${window.location.origin}/m/${slug}/${token}`, {
        width: 320,
        margin: 2,
        color: { dark: "#18181B", light: "#FFFFFF" },
      })
        .catch(() => "")
        .then((code) => setCodes((all) => ({ ...all, [token]: code })));
    }
  }, [tokens, slug]);

  return codes;
}

/** Room layout that is saved in order and goes back to the last saved one on failure. */
function useFloorLayout(initial: FloorLayoutData) {
  const { t, say } = useAdmin();
  const send = useSend();
  const [layout, setLayout] = useState(initial);
  const newest = useRef(initial);
  const saved = useRef(initial);
  const queue = useRef(Promise.resolve());
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  function showLayout(next: FloorLayoutData) {
    newest.current = next;
    setLayout(next);
  }

  function saveLayout(next = newest.current, soon = false): Promise<void> {
    showLayout(next);
    clearTimeout(timer.current);
    if (soon) {
      timer.current = setTimeout(() => void saveLayout(), KEY_SAVE_MS);
      return Promise.resolve();
    }
    queue.current = queue.current.then(async () => {
      if (JSON.stringify(next) === JSON.stringify(saved.current)) return;
      const result = await send("PATCH", "/api/admin/floor-layout", next);
      if (result.data) {
        saved.current = next;
        say(t.tables.roomSaved);
        return;
      }
      say(result.error ?? "", false);
      if (newest.current === next) showLayout(saved.current);
    });
    return queue.current;
  }

  return { layout, showLayout, saveLayout };
}

/** Table places: shown at once, saved after the move, put back when that fails. */
function useTablePlaces(
  tables: TableDTO[],
  setTables: React.Dispatch<React.SetStateAction<TableDTO[]>>,
) {
  const { t, say } = useAdmin();
  const send = useSend();
  type Place = { posX: number; posY: number };
  const newest = useRef<Record<string, Place>>({});
  const saved = useRef<Record<string, Place>>({});
  const timers = useRef<Record<string, ReturnType<typeof setTimeout>>>({});
  const placeOf = (id: string): Place => {
    const table = tables.find((item) => item.id === id);
    return { posX: table?.posX ?? 0, posY: table?.posY ?? 0 };
  };
  const show = (id: string, place: Place) =>
    setTables((all) => all.map((table) => (table.id === id ? { ...table, ...place } : table)));

  function moveTable(id: string, posX: number, posY: number) {
    saved.current[id] ??= placeOf(id);
    newest.current[id] = { posX, posY };
    show(id, { posX, posY });
  }

  function saveTablePlace(id: string, soon = false) {
    clearTimeout(timers.current[id]);
    if (soon) {
      timers.current[id] = setTimeout(() => void save(id), KEY_SAVE_MS);
      return;
    }
    void save(id);
  }

  async function save(id: string) {
    const place = newest.current[id];
    const before = saved.current[id];
    if (!place || (place.posX === before.posX && place.posY === before.posY)) return;
    const result = await send<{ table: TableDTO }>("PATCH", `/api/admin/tables/${id}`, place);
    if (result.data) {
      saved.current[id] = place;
      say(t.tables.moved(result.data.table.tableLabel));
      return;
    }
    say(result.error, false);
    if (newest.current[id] === place) {
      newest.current[id] = before;
      show(id, before);
    }
  }

  return { moveTable, saveTablePlace };
}
