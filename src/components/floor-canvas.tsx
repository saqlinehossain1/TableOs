"use client";

import { Bath, CreditCard, Crown, DoorOpen, Utensils, Wine } from "lucide-react";
import {
  type KeyboardEvent,
  type PointerEvent,
  useEffect,
  useRef,
  useState,
} from "react";
import { useAdmin } from "@/components/admin-shell";
import type { TableDTO } from "@/components/table-manager";
import type {
  FloorLandmark,
  FloorLayoutData,
  FloorPartition,
  LandmarkKind,
} from "@/lib/floor-layout";
import { cn } from "@/lib/utils";

export const PART_ICONS: Record<LandmarkKind, typeof DoorOpen> = {
  ENTRANCE: DoorOpen,
  KITCHEN: Utensils,
  CASHIER: CreditCard,
  BAR: Wine,
  RESTROOM: Bath,
};

/** Corner cut out of the room, for shapes that are not a rectangle. */
const CUTOUTS: Record<string, string> = {
  L_SHAPE: "right-0 h-[42%] w-[40%] rounded-bl-3xl border-l-2",
  L_SHAPE_RIGHT: "left-0 h-[42%] w-[40%] rounded-br-3xl border-r-2",
  U_SHAPE: "left-[30%] h-[34%] w-[40%] rounded-b-3xl border-x-2",
};

const TABLE_SIZE = {
  SQUARE: { width: 96, height: 96, className: "rounded-2xl" },
  ROUND: { width: 104, height: 104, className: "rounded-full" },
  RECTANGLE: { width: 144, height: 88, className: "rounded-2xl" },
};

const ARROWS: Record<string, [number, number]> = {
  ArrowLeft: [-2, 0],
  ArrowRight: [2, 0],
  ArrowUp: [0, -2],
  ArrowDown: [0, 2],
};

const clamp = (value: number, min: number, max: number) =>
  Math.max(min, Math.min(max, value));

type Drag = {
  x: number;
  y: number;
  moved: boolean;
  move: (dx: number, dy: number) => void;
  drop: () => void;
};

/**
 * The room seen from above. All positions are percentages of the room, so it
 * looks the same on every screen. Tables move in one mode, the room in the other.
 */
export function FloorCanvas({
  tables,
  layout,
  editingRoom,
  selectedPart,
  onMoveTable,
  onDropTable,
  onOpenTable,
  onSelectPart,
  onChangeLayout,
  onDropLayout,
}: {
  tables: TableDTO[];
  layout: FloorLayoutData;
  editingRoom: boolean;
  selectedPart: string | null;
  onMoveTable: (id: string, posX: number, posY: number) => void;
  /** `soon` waits a moment, for a row of key presses. */
  onDropTable: (id: string, soon?: boolean) => void;
  onOpenTable: (table: TableDTO) => void;
  onSelectPart: (id: string | null) => void;
  onChangeLayout: (layout: FloorLayoutData) => void;
  onDropLayout: (soon?: boolean) => void;
}) {
  const { t } = useAdmin();
  const words = t.tables;
  const canvas = useRef<HTMLDivElement>(null);
  const drag = useRef<Drag | null>(null);
  const [dragging, setDragging] = useState<string | null>(null);

  // A part just added can be off screen, or behind the bar that changes it.
  useEffect(() => {
    if (!selectedPart) return;
    canvas.current
      ?.querySelector('[aria-pressed="true"]')
      ?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [selectedPart]);

  const snap = (value: number) =>
    layout.snapToGrid ? Math.round(value / 2) * 2 : Math.round(value * 10) / 10;

  /** Pointer handlers for anything that can be dragged. */
  function draggable(id: string, move: Drag["move"], drop: () => void) {
    const end = (event: PointerEvent) => {
      const current = drag.current;
      if (!current) return;
      event.stopPropagation();
      setDragging(null);
      if (current.moved) current.drop();
      // The click that follows a drag must still see `moved`.
      setTimeout(() => {
        if (drag.current === current) drag.current = null;
      });
    };
    return {
      onPointerDown: (event: PointerEvent<HTMLElement>) => {
        if (event.button !== 0) return;
        event.stopPropagation();
        event.currentTarget.setPointerCapture(event.pointerId);
        drag.current = { x: event.clientX, y: event.clientY, moved: false, move, drop };
        setDragging(id);
      },
      onPointerMove: (event: PointerEvent<HTMLElement>) => {
        const current = drag.current;
        const room = canvas.current?.getBoundingClientRect();
        if (!current || !room || !event.currentTarget.hasPointerCapture(event.pointerId))
          return;
        const dx = event.clientX - current.x;
        const dy = event.clientY - current.y;
        if (!current.moved && Math.hypot(dx, dy) < 5) return;
        current.moved = true;
        current.move((dx / room.width) * 100, (dy / room.height) * 100);
      },
      onPointerUp: end,
      onPointerCancel: end,
    };
  }

  const wasDragged = () => drag.current?.moved ?? false;

  const setLandmark = (id: string, patch: Partial<FloorLandmark>) =>
    onChangeLayout({
      ...layout,
      landmarks: layout.landmarks.map((part) =>
        part.id === id ? { ...part, ...patch } : part,
      ),
    });
  const setPartition = (id: string, patch: Partial<FloorPartition>) =>
    onChangeLayout({
      ...layout,
      partitions: layout.partitions.map((part) =>
        part.id === id ? { ...part, ...patch } : part,
      ),
    });

  const moveLandmark = (part: FloorLandmark) => (dx: number, dy: number) =>
    setLandmark(part.id, {
      x: clamp(snap(part.x + dx), 4, 96),
      y: clamp(snap(part.y + dy), 5, 95),
    });
  const movePartition = (part: FloorPartition) => (dx: number, dy: number) =>
    setPartition(part.id, {
      x: clamp(snap(part.x + dx), 0, Math.max(0, 98 - part.width)),
      y: clamp(snap(part.y + dy), 0, Math.max(0, 98 - part.height)),
    });
  const resizePartition = (part: FloorPartition) => (dx: number, dy: number) =>
    setPartition(part.id, {
      width: clamp(snap(part.width + dx), 2, 98 - part.x),
      height: clamp(snap(part.height + dy), 2, 98 - part.y),
    });
  const moveTable = (table: TableDTO) => (dx: number, dy: number) =>
    onMoveTable(
      table.id,
      clamp(Math.round((table.posX + dx) / 2) * 2, 4, 86),
      clamp(Math.round((table.posY + dy) / 2) * 2, 6, 82),
    );

  const byKeys =
    (move: Drag["move"], drop: () => void) => (event: KeyboardEvent<HTMLElement>) => {
      const step = ARROWS[event.key];
      if (!step) return;
      event.preventDefault();
      move(...step);
      drop();
    };

  /** What makes a part of the room selectable and movable while editing it. */
  const partProps = (id: string, label: string, move: Drag["move"]) => ({
    type: "button" as const,
    disabled: !editingRoom,
    "aria-label": label,
    "aria-pressed": selectedPart === id,
    onClick: () => {
      if (!wasDragged()) onSelectPart(id);
    },
    onKeyDown: byKeys(move, () => onDropLayout(true)),
    ...draggable(id, move, () => {
      onSelectPart(id);
      onDropLayout();
    }),
  });
  const partClass = (id: string) =>
    cn(
      "absolute scroll-m-4 scroll-mb-108 lg:scroll-mb-48",
      // Disabled buttons still get pointer events, so they are switched off here.
      editingRoom
        ? "cursor-grab touch-none active:cursor-grabbing"
        : "pointer-events-none",
      selectedPart === id &&
        "ring-2 ring-(--text-primary) ring-offset-2 ring-offset-(--surface)",
    );

  return (
    // Can take the focus, so the arrow keys scroll it when there is no table yet.
    <div
      role="region"
      aria-label={words.plan}
      tabIndex={0}
      className="overflow-x-auto rounded-[14px] border border-(--border-control) bg-(--surface)"
    >
      <div
        ref={canvas}
        className={cn(
          "relative h-145 min-w-176 select-none overflow-hidden bg-[radial-gradient(var(--border-subtle)_1.25px,transparent_1.25px)] bg-size-[20px_20px]",
          layout.floorShape === "OPEN_STUDIO" && "rounded-[48px]",
        )}
      >
        {CUTOUTS[layout.floorShape] && (
          <div
            className={cn(
              "type-small absolute top-0 grid place-items-center border-b-2 border-dashed border-(--border-control) bg-(--surface-low) text-(--text-muted)",
              CUTOUTS[layout.floorShape],
            )}
          >
            {words.outside}
          </div>
        )}

        {layout.partitions.map((part) => (
          <div key={part.id} className="contents">
            <button
              {...partProps(part.id, part.label || words.parts[part.kind], movePartition(part))}
              style={{
                left: `${part.x}%`,
                top: `${part.y}%`,
                width: `${part.width}%`,
                height: `${part.height}%`,
              }}
              className={cn(
                partClass(part.id),
                part.kind === "ROOM_ZONE"
                  ? "z-1 rounded-2xl border-2 border-dashed border-(--accent-text) bg-(--surface-container)/40"
                  : "z-2 rounded-full after:absolute after:-inset-4 after:content-['']",
                part.kind === "WALL" && "bg-(--text-primary)",
                part.kind === "GLASS" &&
                  "border-2 border-(--accent-text) bg-(--surface-container)",
              )}
            >
              {part.kind === "ROOM_ZONE" && part.label && (
                <span className="type-small absolute left-2 top-1.5 max-w-[calc(100%-1rem)] rounded-lg bg-(--surface) px-2 py-0.5 text-left text-(--accent-text)">
                  {part.label}
                </span>
              )}
            </button>
            {editingRoom && selectedPart === part.id && (
              <div
                aria-hidden
                {...draggable(part.id, resizePartition(part), () => onDropLayout())}
                style={{
                  left: `${part.x + part.width}%`,
                  top: `${part.y + part.height}%`,
                }}
                className="absolute z-4 grid h-11 w-11 -translate-x-1/2 -translate-y-1/2 cursor-nwse-resize touch-none place-items-center"
              >
                <span className="h-5 w-5 rounded-full border-2 border-(--surface) bg-(--accent-text)" />
              </div>
            )}
          </div>
        ))}

        {layout.landmarks.map((part) => {
          const Icon = PART_ICONS[part.kind];
          return (
            <button
              key={part.id}
              {...partProps(part.id, part.label, moveLandmark(part))}
              style={{
                left: `${part.x}%`,
                top: `${part.y}%`,
                transform: `translate(-50%, -50%) rotate(${part.rotation}deg)`,
              }}
              className={cn(
                partClass(part.id),
                "type-small z-3 inline-flex min-h-11 items-center gap-1.5 whitespace-nowrap rounded-[10px] border border-(--border-control) bg-(--surface-container) px-3 text-(--text-primary)",
              )}
            >
              <Icon aria-hidden className="h-4 w-4 shrink-0" />
              {part.label}
            </button>
          );
        })}

        {tables.map((table) => {
          const size = TABLE_SIZE[table.shape];
          const state = !table.isActive
            ? words.off
            : table.isReserved
              ? words.reserved
              : null;
          const vip = table.tableType === "VIP";
          return (
            <button
              key={table.id}
              type="button"
              disabled={editingRoom}
              title={table.tableLabel}
              aria-label={[
                table.tableLabel,
                words.seats(table.capacity),
                vip && words.vip,
                state,
              ]
                .filter(Boolean)
                .join(", ")}
              onClick={() => {
                if (!wasDragged()) onOpenTable(table);
              }}
              onKeyDown={byKeys(moveTable(table), () => onDropTable(table.id, true))}
              {...draggable(table.id, moveTable(table), () => onDropTable(table.id))}
              style={{
                width: size.width,
                height: size.height,
                left: `min(${table.posX}%, calc(100% - ${size.width + 8}px))`,
                top: `min(${table.posY}%, calc(100% - ${size.height + 8}px))`,
              }}
              className={cn(
                "type-small absolute z-3 flex flex-col items-center justify-center border-2 p-1.5 leading-tight",
                size.className,
                editingRoom
                  ? "pointer-events-none opacity-40"
                  : "cursor-grab touch-none active:cursor-grabbing",
                dragging === table.id && "z-10 shadow-xl",
                !table.isActive
                  ? "border-dashed border-(--border-control) bg-(--surface-low) text-(--text-muted)"
                  : table.isReserved
                    ? "border-(--warn-text) bg-(--warn-bg) text-(--warn-text)"
                    : "border-(--border-control) bg-(--surface) text-(--text-primary)",
              )}
            >
              <span className="line-clamp-2 max-w-full font-semibold wrap-anywhere">
                {table.tableLabel}
              </span>
              <span className="flex items-center gap-1">
                {vip && <Crown aria-hidden className="h-4 w-4" />}
                {words.seats(table.capacity)}
              </span>
              {state && <span>{state}</span>}
            </button>
          );
        })}
      </div>
    </div>
  );
}
