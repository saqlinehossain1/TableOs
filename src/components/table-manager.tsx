"use client";

import {
  ArrowLeftRight,
  Bath,
  BookmarkCheck,
  Check,
  Columns2,
  CreditCard,
  Crown,
  DoorOpen,
  Download,
  ExternalLink,
  Grid2X2,
  Magnet,
  Map as MapIcon,
  Minus,
  Move,
  Plus,
  Printer,
  QrCode,
  RefreshCw,
  RotateCw,
  Square,
  Trash2,
  Users,
  Utensils,
  Wine,
  X,
} from "lucide-react";
import Link from "next/link";
import QRCode from "qrcode";
import { useEffect, useRef, useState } from "react";
import {
  DEFAULT_FLOOR_LAYOUT,
  type FloorLandmark,
  type FloorLayoutData,
  type FloorPartition,
  type FloorShape,
  type LandmarkKind,
  type PartitionKind,
} from "@/lib/floor-layout";
import type { AdminRestaurantInfo } from "./admin-dashboard";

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

type DragState = {
  id: string;
  startClientX: number;
  startClientY: number;
  origPosX: number;
  origPosY: number;
  moved: boolean;
};

function renderSeatDots(
  capacity: number,
  shape: "SQUARE" | "ROUND" | "RECTANGLE",
  tone: "REGULAR" | "VIP" | "RESERVED" | "DISABLED",
) {
  const count = Math.min(8, Math.max(2, capacity));
  const topCount = Math.ceil(count / 2);
  const bottomCount = Math.floor(count / 2);

  const chairColor =
    tone === "VIP"
      ? "bg-amber-400/50 border-amber-500/40"
      : tone === "RESERVED"
        ? "bg-indigo-400/50 border-indigo-500/40"
        : tone === "DISABLED"
          ? "bg-zinc-200 border-zinc-300"
          : "bg-zinc-300/80 border-zinc-300";

  if (shape === "ROUND") {
    const seats = Array.from({ length: count }, (_, idx) => {
      const angle = (idx / count) * Math.PI * 2 - Math.PI / 2;
      const x = 50 + Math.cos(angle) * 58;
      const y = 50 + Math.sin(angle) * 58;
      return { x, y };
    });
    return seats.map((pos, idx) => (
      <span
        key={idx}
        style={{ left: `${pos.x}%`, top: `${pos.y}%` }}
        className={`pointer-events-none absolute h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border ${chairColor}`}
      />
    ));
  }

  return (
    <>
      <div className="pointer-events-none absolute -top-2 left-2.5 right-2.5 flex justify-around">
        {Array.from({ length: topCount }).map((_, i) => (
          <span
            key={`t-${i}`}
            className={`h-2 w-4 rounded-t-sm border ${chairColor}`}
          />
        ))}
      </div>
      <div className="pointer-events-none absolute -bottom-2 left-2.5 right-2.5 flex justify-around">
        {Array.from({ length: bottomCount }).map((_, i) => (
          <span
            key={`b-${i}`}
            className={`h-2 w-4 rounded-b-sm border ${chairColor}`}
          />
        ))}
      </div>
    </>
  );
}

const FLOOR_SHAPES: Array<{ value: FloorShape; label: string }> = [
  { value: "RECTANGLE", label: "Rectangle" },
  { value: "L_SHAPE", label: "L-Shape Left" },
  { value: "L_SHAPE_RIGHT", label: "L-Shape Right" },
  { value: "U_SHAPE", label: "U-Shape Courtyard" },
  { value: "OPEN_STUDIO", label: "Open Loft" },
];

const LANDMARK_META: Record<
  LandmarkKind,
  { defaultLabel: string; icon: typeof DoorOpen; badgeClass: string }
> = {
  ENTRANCE: {
    defaultLabel: "Main Entrance",
    icon: DoorOpen,
    badgeClass: "border-[#2F5D46]/40 bg-[#E3EAE4] text-[#2F5D46]",
  },
  KITCHEN: {
    defaultLabel: "Kitchen Pass",
    icon: Utensils,
    badgeClass: "border-amber-300 bg-amber-50 text-amber-800",
  },
  CASHIER: {
    defaultLabel: "Cashier Counter",
    icon: CreditCard,
    badgeClass: "border-indigo-300 bg-indigo-50 text-indigo-800",
  },
  BAR: {
    defaultLabel: "Bar / Drinks",
    icon: Wine,
    badgeClass: "border-rose-300 bg-rose-50 text-rose-800",
  },
  RESTROOM: {
    defaultLabel: "Restroom",
    icon: Bath,
    badgeClass: "border-zinc-300 bg-zinc-100 text-zinc-700",
  },
};

export function TableManager({
  restaurant,
  initialTables,
  initialFloorLayout = DEFAULT_FLOOR_LAYOUT,
}: {
  userName: string;
  restaurant: AdminRestaurantInfo;
  initialTables: TableDTO[];
  initialFloorLayout?: FloorLayoutData;
  supportSession?: { impersonatorName: string };
}) {
  const [tables, setTables] = useState<TableDTO[]>(initialTables);
  const [floorLayout, setFloorLayout] =
    useState<FloorLayoutData>(initialFloorLayout);
  const [savingLayout, setSavingLayout] = useState(false);
  const [selectedElement, setSelectedElement] = useState<
    | { type: "LANDMARK"; id: string }
    | { type: "PARTITION"; id: string }
    | null
  >(null);
  const [viewMode, setViewMode] = useState<"MAP" | "CARDS">("MAP");
  const [origin, setOrigin] = useState("");
  const [qrImages, setQrImages] = useState<Record<string, string>>({});
  const [saveNotice, setSaveNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Add Table Form
  const [newLabel, setNewLabel] = useState("");
  const [newCapacity, setNewCapacity] = useState("4");
  const [newType, setNewType] = useState<"REGULAR" | "VIP">("REGULAR");
  const [newShape, setNewShape] = useState<"SQUARE" | "ROUND" | "RECTANGLE">(
    "SQUARE",
  );
  const [adding, setAdding] = useState(false);

  // Drag & Drop Refs (Tables + Architectural Landmarks + Partitions)
  const canvasRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<DragState | null>(null);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const dragElementRef = useRef<{
    type: "LANDMARK" | "PARTITION";
    mode: "MOVE" | "RESIZE";
    id: string;
    startClientX: number;
    startClientY: number;
    origX: number;
    origY: number;
    origW: number;
    origH: number;
    moved: boolean;
  } | null>(null);
  const [draggingElementId, setDraggingElementId] = useState<string | null>(
    null,
  );

  function snapCoord(value: number): number {
    return floorLayout.snapToGrid ? Math.round(value / 2) * 2 : Math.round(value * 10) / 10;
  }

  async function persistFloorLayout(
    nextLayout: FloorLayoutData,
    notice = "Saved floor layout",
  ) {
    setFloorLayout(nextLayout);
    setSavingLayout(true);
    try {
      const res = await fetch("/api/admin/floor-layout", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(nextLayout),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error || "Could not save floor layout.");
        return;
      }
      showSavedNotice(notice);
    } catch {
      setError("Network error while saving floor layout.");
    } finally {
      setSavingLayout(false);
    }
  }

  function addLandmark(kind: LandmarkKind) {
    const meta = LANDMARK_META[kind];
    const id = `lm-${kind.toLowerCase()}-${Date.now().toString(36)}`;
    const nextLandmark: FloorLandmark = {
      id,
      kind,
      label: meta.defaultLabel,
      x: 50,
      y: 22,
      rotation: 0,
    };
    const next: FloorLayoutData = {
      ...floorLayout,
      landmarks: [...floorLayout.landmarks, nextLandmark],
    };
    setSelectedElement({ type: "LANDMARK", id });
    void persistFloorLayout(next, `Added ${meta.defaultLabel}`);
  }

  function addPartition(kind: PartitionKind) {
    const id = `pt-${kind.toLowerCase()}-${Date.now().toString(36)}`;
    const nextPartition: FloorPartition =
      kind === "ROOM_ZONE"
        ? {
            id,
            kind,
            label: "VIP / Private Room",
            x: 10,
            y: 18,
            width: 32,
            height: 34,
            rotation: 0,
          }
        : {
            id,
            kind,
            label: kind === "GLASS" ? "Glass Divider" : "Partition Wall",
            x: 34,
            y: 44,
            width: 26,
            height: 2.5,
            rotation: 0,
          };
    const next: FloorLayoutData = {
      ...floorLayout,
      partitions: [...floorLayout.partitions, nextPartition],
    };
    setSelectedElement({ type: "PARTITION", id });
    void persistFloorLayout(next, `Added ${nextPartition.label}`);
  }

  function rotateSelectedElement() {
    if (!selectedElement) return;
    if (selectedElement.type === "LANDMARK") {
      const next: FloorLayoutData = {
        ...floorLayout,
        landmarks: floorLayout.landmarks.map((lm) =>
          lm.id === selectedElement.id
            ? { ...lm, rotation: (lm.rotation + 90) % 360 }
            : lm,
        ),
      };
      void persistFloorLayout(next, "Rotated fixture");
      return;
    }
    const next: FloorLayoutData = {
      ...floorLayout,
      partitions: floorLayout.partitions.map((pt) => {
        if (pt.id !== selectedElement.id) return pt;
        // Swap width & height proportionally so horizontal walls flip vertical cleanly
        const nextW = Math.max(2, Math.min(90, Math.round(pt.height * 1.6)));
        const nextH = Math.max(2, Math.min(85, Math.round(pt.width * 0.6)));
        return {
          ...pt,
          width: pt.kind === "ROOM_ZONE" ? pt.height : nextW,
          height: pt.kind === "ROOM_ZONE" ? pt.width : nextH,
        };
      }),
    };
    void persistFloorLayout(next, "Rotated partition");
  }

  function deleteSelectedElement() {
    if (!selectedElement) return;
    if (selectedElement.type === "LANDMARK") {
      const next: FloorLayoutData = {
        ...floorLayout,
        landmarks: floorLayout.landmarks.filter(
          (lm) => lm.id !== selectedElement.id,
        ),
      };
      setSelectedElement(null);
      void persistFloorLayout(next, "Removed fixture");
      return;
    }
    const next: FloorLayoutData = {
      ...floorLayout,
      partitions: floorLayout.partitions.filter(
        (pt) => pt.id !== selectedElement.id,
      ),
    };
    setSelectedElement(null);
    void persistFloorLayout(next, "Removed partition");
  }

  function handleElementPointerDown(
    e: React.PointerEvent<HTMLDivElement>,
    type: "LANDMARK" | "PARTITION",
    id: string,
    mode: "MOVE" | "RESIZE" = "MOVE",
  ) {
    if (e.button !== 0) return;
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    setSelectedElement({ type, id });
    if (type === "LANDMARK") {
      const lm = floorLayout.landmarks.find((item) => item.id === id);
      if (!lm) return;
      dragElementRef.current = {
        type,
        mode,
        id,
        startClientX: e.clientX,
        startClientY: e.clientY,
        origX: lm.x,
        origY: lm.y,
        origW: 0,
        origH: 0,
        moved: false,
      };
    } else {
      const pt = floorLayout.partitions.find((item) => item.id === id);
      if (!pt) return;
      dragElementRef.current = {
        type,
        mode,
        id,
        startClientX: e.clientX,
        startClientY: e.clientY,
        origX: pt.x,
        origY: pt.y,
        origW: pt.width,
        origH: pt.height,
        moved: false,
      };
    }
    setDraggingElementId(id);
  }

  function handleElementPointerMove(e: React.PointerEvent<HTMLDivElement>) {
    const drag = dragElementRef.current;
    const canvas = canvasRef.current;
    if (!drag || !canvas) return;
    e.stopPropagation();

    const dx = e.clientX - drag.startClientX;
    const dy = e.clientY - drag.startClientY;
    if (!drag.moved && Math.hypot(dx, dy) < 4) return;
    drag.moved = true;

    const rect = canvas.getBoundingClientRect();
    const deltaX = (dx / rect.width) * 100;
    const deltaY = (dy / rect.height) * 100;

    if (drag.type === "LANDMARK") {
      const x = Math.max(4, Math.min(96, snapCoord(drag.origX + deltaX)));
      const y = Math.max(5, Math.min(95, snapCoord(drag.origY + deltaY)));
      setFloorLayout((prev) => ({
        ...prev,
        landmarks: prev.landmarks.map((lm) =>
          lm.id === drag.id ? { ...lm, x, y } : lm,
        ),
      }));
      return;
    }

    if (drag.mode === "RESIZE") {
      const width = Math.max(2, Math.min(94 - drag.origX, snapCoord(drag.origW + deltaX)));
      const height = Math.max(2, Math.min(94 - drag.origY, snapCoord(drag.origH + deltaY)));
      setFloorLayout((prev) => ({
        ...prev,
        partitions: prev.partitions.map((pt) =>
          pt.id === drag.id ? { ...pt, width, height } : pt,
        ),
      }));
    } else {
      const x = Math.max(1, Math.min(98 - drag.origW, snapCoord(drag.origX + deltaX)));
      const y = Math.max(1, Math.min(98 - drag.origH, snapCoord(drag.origY + deltaY)));
      setFloorLayout((prev) => ({
        ...prev,
        partitions: prev.partitions.map((pt) =>
          pt.id === drag.id ? { ...pt, x, y } : pt,
        ),
      }));
    }
  }

  async function handleElementPointerUp(e: React.PointerEvent<HTMLDivElement>) {
    const drag = dragElementRef.current;
    if (!drag) return;
    e.stopPropagation();
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    dragElementRef.current = null;
    setDraggingElementId(null);

    if (drag.moved) {
      await persistFloorLayout(floorLayout, "Saved floor layout");
    }
  }

  // Selected Table Modal State
  const [selectedTableId, setSelectedTableId] = useState<string | null>(null);
  const selectedTable =
    tables.find((t) => t.id === selectedTableId) ?? null;

  const [editLabel, setEditLabel] = useState("");
  const [editCapacity, setEditCapacity] = useState("4");
  const [editType, setEditType] = useState<"REGULAR" | "VIP">("REGULAR");
  const [editShape, setEditShape] = useState<"SQUARE" | "ROUND" | "RECTANGLE">(
    "SQUARE",
  );
  const [editReserved, setEditReserved] = useState(false);
  const [editActive, setEditActive] = useState(true);
  const [swapTargetId, setSwapTargetId] = useState("");
  const [savingModal, setSavingModal] = useState(false);

  useEffect(() => {
    setOrigin(window.location.origin);
  }, []);

  useEffect(() => {
    if (!origin) return;
    let cancelled = false;

    async function renderAll() {
      const next: Record<string, string> = {};
      for (const table of tables) {
        const url = `${origin}/m/${restaurant.slug}/${table.qrToken}`;
        next[table.id] = await QRCode.toDataURL(url, {
          width: 320,
          margin: 2,
          color: { dark: "#18181B", light: "#FFFFFF" },
        });
      }
      if (!cancelled) {
        setQrImages(next);
      }
    }
    renderAll();

    return () => {
      cancelled = true;
    };
  }, [tables, origin, restaurant.slug]);

  function openTableModal(table: TableDTO) {
    setSelectedTableId(table.id);
    setEditLabel(table.tableLabel);
    setEditCapacity(String(table.capacity));
    setEditType(table.tableType);
    setEditShape(table.shape);
    setEditReserved(table.isReserved);
    setEditActive(table.isActive);
    setSwapTargetId("");
    setError(null);
  }

  function showSavedNotice(msg: string) {
    setSaveNotice(msg);
    setTimeout(() => {
      setSaveNotice((prev) => (prev === msg ? null : prev));
    }, 2200);
  }

  async function patchTable(
    id: string,
    payload: Record<string, unknown>,
    notice?: string,
  ): Promise<TableDTO | null> {
    const res = await fetch(`/api/admin/tables/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Could not update table.");
      return null;
    }
    setTables((prev) => prev.map((t) => (t.id === id ? data.table : t)));
    if (notice) showSavedNotice(notice);
    return data.table;
  }

  function handlePointerDown(
    e: React.PointerEvent<HTMLDivElement>,
    table: TableDTO,
  ) {
    if (e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      id: table.id,
      startClientX: e.clientX,
      startClientY: e.clientY,
      origPosX: table.posX,
      origPosY: table.posY,
      moved: false,
    };
    setDraggingId(table.id);
  }

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    const drag = dragRef.current;
    const canvas = canvasRef.current;
    if (!drag || !canvas) return;

    const dx = e.clientX - drag.startClientX;
    const dy = e.clientY - drag.startClientY;
    if (!drag.moved && Math.hypot(dx, dy) < 5) {
      return;
    }
    drag.moved = true;

    const rect = canvas.getBoundingClientRect();
    const deltaXPercent = (dx / rect.width) * 100;
    const deltaYPercent = (dy / rect.height) * 100;

    const snappedX = Math.round((drag.origPosX + deltaXPercent) / 2) * 2;
    const snappedY = Math.round((drag.origPosY + deltaYPercent) / 2) * 2;
    const clampedX = Math.max(4, Math.min(86, snappedX));
    const clampedY = Math.max(6, Math.min(82, snappedY));

    setTables((prev) =>
      prev.map((t) =>
        t.id === drag.id ? { ...t, posX: clampedX, posY: clampedY } : t,
      ),
    );
  }

  async function handlePointerUp(e: React.PointerEvent<HTMLDivElement>) {
    const drag = dragRef.current;
    if (!drag) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    dragRef.current = null;
    setDraggingId(null);

    const currentTable = tables.find((t) => t.id === drag.id);
    if (!currentTable) return;

    if (!drag.moved) {
      openTableModal(currentTable);
      return;
    }

    if (
      currentTable.posX !== drag.origPosX ||
      currentTable.posY !== drag.origPosY
    ) {
      await patchTable(
        currentTable.id,
        { posX: currentTable.posX, posY: currentTable.posY },
        `Saved ${currentTable.tableLabel} position`,
      );
    }
  }

  async function handleAddTable(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setAdding(true);
    try {
      const res = await fetch("/api/admin/tables", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tableLabel: newLabel,
          capacity: Number(newCapacity) || 4,
          tableType: newType,
          shape: newShape,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not create table.");
        return;
      }
      setTables((prev) => [...prev, data.table]);
      setNewLabel("");
      setNewCapacity("4");
      showSavedNotice(`Added ${data.table.tableLabel} to floor map`);
    } finally {
      setAdding(false);
    }
  }

  async function handleSaveModal(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedTable) return;
    setSavingModal(true);
    setError(null);
    try {
      const updated = await patchTable(
        selectedTable.id,
        {
          tableLabel: editLabel,
          capacity: Number(editCapacity) || 4,
          tableType: editType,
          shape: editShape,
          isReserved: editReserved,
          isActive: editActive,
        },
        `Updated ${editLabel}`,
      );
      if (updated) {
        setSelectedTableId(null);
      }
    } finally {
      setSavingModal(false);
    }
  }

  async function handleSwapLabels() {
    if (!selectedTable || !swapTargetId) return;
    const other = tables.find((t) => t.id === swapTargetId);
    if (!other) return;

    setSavingModal(true);
    try {
      const currentName = selectedTable.tableLabel;
      const otherName = other.tableLabel;
      await Promise.all([
        patchTable(selectedTable.id, { tableLabel: otherName }),
        patchTable(other.id, { tableLabel: currentName }),
      ]);
      setEditLabel(otherName);
      setSwapTargetId("");
      showSavedNotice(`Swapped "${currentName}" ↔ "${otherName}"`);
    } finally {
      setSavingModal(false);
    }
  }

  async function handleRegenerateQr(table: TableDTO) {
    const ok = window.confirm(
      `Regenerate QR code for "${table.tableLabel}"? The old printed QR code will stop working immediately.`,
    );
    if (!ok) return;
    await patchTable(
      table.id,
      { regenerateQr: true },
      `Rotated QR for ${table.tableLabel}`,
    );
  }

  async function handleDeleteTable(table: TableDTO) {
    if (!window.confirm(`Delete "${table.tableLabel}" from your floor plan?`)) {
      return;
    }
    const res = await fetch(`/api/admin/tables/${table.id}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setTables((prev) => prev.filter((t) => t.id !== table.id));
      if (selectedTableId === table.id) {
        setSelectedTableId(null);
      }
      showSavedNotice(`Removed ${table.tableLabel}`);
    }
  }

  function downloadQr(table: TableDTO) {
    const src = qrImages[table.id];
    if (!src) return;
    const link = document.createElement("a");
    link.href = src;
    link.download = `tableos-${restaurant.slug}-${table.tableLabel
      .toLowerCase()
      .replace(/\s+/g, "-")}.png`;
    link.click();
  }

  return (
    <div
      className="min-h-screen bg-transparent"
      style={
        {
          "--restaurant-accent": restaurant.accentColor,
          "--accent-primary": restaurant.accentColor,
        } as React.CSSProperties
      }
    >
      <main className="mx-auto max-w-7xl space-y-5 px-6 py-7 pb-24 md:pb-10 md:pl-28">
        {saveNotice && (
          <div
            role="status"
            aria-live="polite"
            className="pointer-events-none fixed bottom-20 right-6 z-50 inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50/95 px-3.5 py-1.5 text-xs font-semibold text-emerald-800 shadow-lg backdrop-blur-sm animate-modal-pop md:bottom-6 print:hidden"
          >
            <Check className="h-3.5 w-3.5 shrink-0" />
            {saveNotice}
          </div>
        )}
        {/* Top Action Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 print:hidden">
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="font-display text-3xl font-semibold tracking-[-0.025em] text-[#1C211E]">
              Restaurant 2D Floor Map &amp; QR Codes
            </h2>
            <span className="rounded-full border border-[#E1DED4] bg-[#FBFAF7] px-3 py-1 text-xs font-medium tabular-nums text-[#5F665E]">
              {tables.length} / {restaurant.maxTables} tables
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="inline-flex rounded-xl border border-zinc-200 bg-[#F4F1EC] p-1">
              <button
                type="button"
                onClick={() => setViewMode("MAP")}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                  viewMode === "MAP"
                    ? "bg-white text-zinc-900 shadow-xs"
                    : "text-zinc-600 hover:text-zinc-900"
                }`}
              >
                <MapIcon className="h-3.5 w-3.5" />
                2D Floor Map
              </button>
              <button
                type="button"
                onClick={() => setViewMode("CARDS")}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                  viewMode === "CARDS"
                    ? "bg-white text-zinc-900 shadow-xs"
                    : "text-zinc-600 hover:text-zinc-900"
                }`}
              >
                <Grid2X2 className="h-3.5 w-3.5" />
                Print QR Cards
              </button>
            </div>

            {tables.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setViewMode("CARDS");
                  setTimeout(() => window.print(), 120);
                }}
                className="btn-tactile-primary inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold"
              >
                <Printer className="h-4 w-4" />
                Print All QR
              </button>
            )}
          </div>
        </div>

        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 print:hidden">
            {error}
          </div>
        )}

        {/* Quick Add Table Bar */}
        <form
          onSubmit={handleAddTable}
          className="surface-card grid grid-cols-1 items-end gap-3 rounded-2xl p-4 sm:grid-cols-12 print:hidden"
        >
          <label className="flex flex-col gap-1 sm:col-span-3">
            <span className="text-xs font-semibold text-zinc-500">
              Table Name
            </span>
            <input
              type="text"
              required
              value={newLabel}
              onChange={(e) => setNewLabel(e.target.value)}
              placeholder="e.g. Table 7"
              className="w-full rounded-xl border border-zinc-200 bg-[#FAF8F5] px-3 py-2 text-sm outline-none focus:border-orange-500 focus:bg-white"
            />
          </label>
          <label className="flex flex-col gap-1 sm:col-span-2">
            <span className="text-xs font-semibold text-zinc-500">Seats</span>
            <input
              type="number"
              min={1}
              max={50}
              value={newCapacity}
              onChange={(e) => setNewCapacity(e.target.value)}
              className="w-full rounded-xl border border-zinc-200 bg-[#FAF8F5] px-3 py-2 text-sm tabular-nums outline-none focus:border-orange-500 focus:bg-white"
            />
          </label>
          <label className="flex flex-col gap-1 sm:col-span-2">
            <span className="text-xs font-semibold text-zinc-500">Tier</span>
            <select
              value={newType}
              onChange={(e) =>
                setNewType(e.target.value as "REGULAR" | "VIP")
              }
              className="w-full rounded-xl border border-zinc-200 bg-[#FAF8F5] px-3 py-2 text-sm outline-none focus:border-orange-500 focus:bg-white"
            >
              <option value="REGULAR">Regular</option>
              <option value="VIP">VIP</option>
            </select>
          </label>
          <label className="flex flex-col gap-1 sm:col-span-3">
            <span className="text-xs font-semibold text-zinc-500">Shape</span>
            <select
              value={newShape}
              onChange={(e) =>
                setNewShape(
                  e.target.value as "SQUARE" | "ROUND" | "RECTANGLE",
                )
              }
              className="w-full rounded-xl border border-zinc-200 bg-[#FAF8F5] px-3 py-2 text-sm outline-none focus:border-orange-500 focus:bg-white"
            >
              <option value="SQUARE">Square</option>
              <option value="ROUND">Round</option>
              <option value="RECTANGLE">Rectangle</option>
            </select>
          </label>
          <div className="sm:col-span-2">
            <button
              type="submit"
              disabled={adding || tables.length >= restaurant.maxTables}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-zinc-900 px-4 py-2 text-xs font-semibold text-white transition hover:bg-zinc-800 disabled:opacity-50"
            >
              <Plus className="h-4 w-4" />
              {adding ? "Adding..." : "Add Table"}
            </button>
          </div>
        </form>

        {viewMode === "MAP" && (
          <section className="space-y-3 print:hidden">
            {/* Architectural Floor Studio Toolbar */}
            <div className="surface-card flex flex-col gap-3 rounded-2xl p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="mr-1 text-[11px] font-semibold uppercase tracking-wider text-[#5F665E]">
                    Floor Shape:
                  </span>
                  {FLOOR_SHAPES.map((shape) => {
                    const active = floorLayout.floorShape === shape.value;
                    return (
                      <button
                        key={shape.value}
                        type="button"
                        onClick={() =>
                          void persistFloorLayout(
                            { ...floorLayout, floorShape: shape.value },
                            `Floor shape: ${shape.label}`,
                          )
                        }
                        className={`cursor-pointer rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
                          active
                            ? "border-[#2F5D46] bg-[#E3EAE4] text-[#2F5D46]"
                            : "border-[#E1DED4] bg-[#FBFAF7] text-[#5F665E] hover:text-[#1C211E]"
                        }`}
                      >
                        {shape.label}
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      void persistFloorLayout(
                        { ...floorLayout, snapToGrid: !floorLayout.snapToGrid },
                        floorLayout.snapToGrid ? "Freehand snap off" : "Snap to grid on",
                      )
                    }
                    className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
                      floorLayout.snapToGrid
                        ? "border-[#2F5D46] bg-[#E3EAE4] text-[#2F5D46]"
                        : "border-[#E1DED4] bg-[#FBFAF7] text-[#5F665E]"
                    }`}
                  >
                    <Magnet className="h-3.5 w-3.5" />
                    Snap Grid
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedElement(null);
                      void persistFloorLayout(
                        DEFAULT_FLOOR_LAYOUT,
                        "Reset floor layout to default",
                      );
                    }}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[#E1DED4] bg-[#FBFAF7] px-2.5 py-1 text-xs font-medium text-[#5F665E] transition hover:text-[#1C211E]"
                  >
                    <RefreshCw className="h-3 w-3" />
                    Reset
                  </button>
                  {savingLayout && (
                    <span className="text-[11px] font-medium text-[#5F665E]">
                      Saving...
                    </span>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E1DED4] pt-3">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="mr-1 text-[11px] font-semibold uppercase tracking-wider text-[#5F665E]">
                    Add Zone:
                  </span>
                  {(Object.keys(LANDMARK_META) as LandmarkKind[]).map((kind) => {
                    const meta = LANDMARK_META[kind];
                    const Icon = meta.icon;
                    return (
                      <button
                        key={kind}
                        type="button"
                        onClick={() => addLandmark(kind)}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[#E1DED4] bg-[#FBFAF7] px-2.5 py-1 text-xs font-medium text-[#1C211E] transition hover:border-[#2F5D46]/50 hover:bg-[#E3EAE4]/60"
                      >
                        <Icon className="h-3.5 w-3.5 text-[#2F5D46]" />+{" "}
                        {meta.defaultLabel.split(" ")[0]}
                      </button>
                    );
                  })}
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="mr-1 text-[11px] font-semibold uppercase tracking-wider text-[#5F665E]">
                    Rooms &amp; Walls:
                  </span>
                  <button
                    type="button"
                    onClick={() => addPartition("WALL")}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[#E1DED4] bg-[#FBFAF7] px-2.5 py-1 text-xs font-medium text-[#1C211E] transition hover:border-[#2F5D46]/50 hover:bg-[#E3EAE4]/60"
                  >
                    <Minus className="h-3.5 w-3.5" />+ Wall
                  </button>
                  <button
                    type="button"
                    onClick={() => addPartition("GLASS")}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[#E1DED4] bg-[#FBFAF7] px-2.5 py-1 text-xs font-medium text-[#1C211E] transition hover:border-[#2F5D46]/50 hover:bg-[#E3EAE4]/60"
                  >
                    <Columns2 className="h-3.5 w-3.5 text-sky-600" />+ Glass
                  </button>
                  <button
                    type="button"
                    onClick={() => addPartition("ROOM_ZONE")}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[#E1DED4] bg-[#FBFAF7] px-2.5 py-1 text-xs font-medium text-[#1C211E] transition hover:border-[#2F5D46]/50 hover:bg-[#E3EAE4]/60"
                  >
                    <Square className="h-3.5 w-3.5 text-[#2F5D46]" />+ Room Zone
                  </button>
                </div>
              </div>

              {/* Selected Landmark / Partition Inspector */}
              {selectedElement && (() => {
                const selectedLandmark =
                  selectedElement.type === "LANDMARK"
                    ? floorLayout.landmarks.find((l) => l.id === selectedElement.id)
                    : null;
                const selectedPartition =
                  selectedElement.type === "PARTITION"
                    ? floorLayout.partitions.find((p) => p.id === selectedElement.id)
                    : null;
                const activeItem = selectedLandmark ?? selectedPartition;
                if (!activeItem) return null;

                return (
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#2F5D46]/30 bg-[#E3EAE4]/45 px-3 py-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-[#2F5D46]">
                        Selected{" "}
                        {selectedElement.type === "LANDMARK"
                          ? "Fixture"
                          : "Room / Wall"}
                        :
                      </span>
                      <input
                        type="text"
                        value={activeItem.label}
                        onChange={(e) => {
                          const val = e.target.value;
                          setFloorLayout((prev) =>
                            selectedElement.type === "LANDMARK"
                              ? {
                                  ...prev,
                                  landmarks: prev.landmarks.map((lm) =>
                                    lm.id === selectedElement.id
                                      ? { ...lm, label: val }
                                      : lm,
                                  ),
                                }
                              : {
                                  ...prev,
                                  partitions: prev.partitions.map((pt) =>
                                    pt.id === selectedElement.id
                                      ? { ...pt, label: val }
                                      : pt,
                                  ),
                                },
                          );
                        }}
                        onBlur={() =>
                          void persistFloorLayout(floorLayout, "Updated label")
                        }
                        placeholder="Label name..."
                        className="rounded-lg border border-[#E1DED4] bg-[#FBFAF7] px-2.5 py-1 text-xs font-semibold text-[#1C211E] outline-none focus:border-[#2F5D46]"
                      />
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={rotateSelectedElement}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[#E1DED4] bg-[#FBFAF7] px-2.5 py-1 text-xs font-medium text-[#1C211E] hover:bg-[#EDEBE4]"
                      >
                        <RotateCw className="h-3.5 w-3.5" />
                        Rotate 90°
                      </button>
                      <button
                        type="button"
                        onClick={deleteSelectedElement}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-medium text-rose-700 hover:bg-rose-100"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Remove
                      </button>
                      <button
                        type="button"
                        onClick={() => setSelectedElement(null)}
                        aria-label="Close inspector"
                        className="cursor-pointer rounded-lg p-1 text-[#5F665E] hover:bg-[#EDEBE4]"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })()}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-zinc-600">
              <div className="flex flex-wrap items-center gap-4">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-3 w-3 rounded border border-zinc-300 bg-white" />
                  Regular
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-3 w-3 rounded border border-amber-400 bg-amber-50" />
                  VIP
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-3 w-3 rounded border border-indigo-400 bg-indigo-50" />
                  Reserved
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-3 w-3 rounded border border-dashed border-zinc-300 bg-zinc-100" />
                  Disabled
                </span>
              </div>
              <span className="inline-flex items-center gap-1 text-zinc-500">
                <Move className="h-3.5 w-3.5" />
                Drag tables, kitchen, entrance, cashier &amp; rooms · Resize room corners
              </span>
            </div>

            <div
              ref={canvasRef}
              onClick={() => setSelectedElement(null)}
              className={`relative h-[580px] w-full overflow-hidden border-2 border-[#E1DED4] bg-white shadow-xs select-none transition-[border-radius] duration-300 ${
                floorLayout.floorShape === "OPEN_STUDIO"
                  ? "rounded-[48px]"
                  : "rounded-2xl"
              }`}
              style={{
                backgroundImage:
                  "radial-gradient(#D4D4D8 1.25px, transparent 1.25px)",
                backgroundSize: "20px 20px",
              }}
            >
              {/* Architectural Floor Shape Cutouts / Voids */}
              {floorLayout.floorShape === "L_SHAPE" && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute right-0 top-0 z-0 flex h-[42%] w-[40%] items-center justify-center rounded-bl-3xl border-b-2 border-l-2 border-dashed border-[#C7C2B5] bg-[#EDEBE4]/85"
                >
                  <span className="rounded-full bg-[#FBFAF7]/90 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#5F665E]">
                    Outside / Cutout
                  </span>
                </div>
              )}
              {floorLayout.floorShape === "L_SHAPE_RIGHT" && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute left-0 top-0 z-0 flex h-[42%] w-[40%] items-center justify-center rounded-br-3xl border-b-2 border-r-2 border-dashed border-[#C7C2B5] bg-[#EDEBE4]/85"
                >
                  <span className="rounded-full bg-[#FBFAF7]/90 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#5F665E]">
                    Outside / Cutout
                  </span>
                </div>
              )}
              {floorLayout.floorShape === "U_SHAPE" && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute left-[30%] top-0 z-0 flex h-[34%] w-[40%] items-center justify-center rounded-b-3xl border-x-2 border-b-2 border-dashed border-[#C7C2B5] bg-[#EDEBE4]/85"
                >
                  <span className="rounded-full bg-[#FBFAF7]/90 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#5F665E]">
                    Courtyard / Void
                  </span>
                </div>
              )}

              {/* Draggable & Resizable Partitions / Room Zones */}
              {floorLayout.partitions.map((part) => {
                const isSelected =
                  selectedElement?.type === "PARTITION" &&
                  selectedElement.id === part.id;
                const isDraggingPart = draggingElementId === part.id;

                const partStyle =
                  part.kind === "ROOM_ZONE"
                    ? "border-2 border-dashed border-[#2F5D46]/45 bg-[#E3EAE4]/30 rounded-2xl z-[2]"
                    : part.kind === "GLASS"
                      ? "border-2 border-sky-400/80 bg-sky-100/50 backdrop-blur-[1px] rounded-full z-[6]"
                      : "bg-[#2C332F] border border-[#1C211E] rounded-full shadow-xs z-[6]";

                return (
                  <div
                    key={part.id}
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedElement({ type: "PARTITION", id: part.id });
                    }}
                    onPointerDown={(e) =>
                      handleElementPointerDown(e, "PARTITION", part.id, "MOVE")
                    }
                    onPointerMove={handleElementPointerMove}
                    onPointerUp={handleElementPointerUp}
                    style={{
                      left: `${part.x}%`,
                      top: `${part.y}%`,
                      width: `${part.width}%`,
                      height: `${part.height}%`,
                    }}
                    className={`absolute touch-none cursor-grab active:cursor-grabbing ${partStyle} ${
                      isSelected
                        ? "ring-2 ring-[#2F5D46] ring-offset-2"
                        : ""
                    } ${isDraggingPart ? "opacity-90" : ""}`}
                  >
                    {part.kind === "ROOM_ZONE" && part.label && (
                      <span className="pointer-events-none absolute left-2.5 top-2 rounded-lg border border-[#E1DED4] bg-[#FBFAF7]/95 px-2 py-0.5 text-[11px] font-semibold text-[#2F5D46] shadow-2xs">
                        {part.label}
                      </span>
                    )}
                    {part.kind !== "ROOM_ZONE" && isSelected && part.label && (
                      <span className="pointer-events-none absolute -top-6 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-md bg-[#1C211E] px-2 py-0.5 text-[10px] font-semibold text-[#F6F5F1]">
                        {part.label}
                      </span>
                    )}

                    {/* Bottom-Right Resize Handle */}
                    <div
                      onPointerDown={(e) =>
                        handleElementPointerDown(
                          e,
                          "PARTITION",
                          part.id,
                          "RESIZE",
                        )
                      }
                      onPointerMove={handleElementPointerMove}
                      onPointerUp={handleElementPointerUp}
                      title="Drag to resize"
                      className={`absolute -bottom-1.5 -right-1.5 h-3.5 w-3.5 cursor-nwse-resize rounded-full border-2 border-white bg-[#2F5D46] shadow-sm transition-opacity ${
                        isSelected ? "opacity-100" : "opacity-0 hover:opacity-100"
                      }`}
                    />
                  </div>
                );
              })}

              {/* Movable Architectural Landmarks (Entrance, Kitchen, Cashier, Bar, Restroom) */}
              {floorLayout.landmarks.map((lm) => {
                const meta = LANDMARK_META[lm.kind] ?? LANDMARK_META.ENTRANCE;
                const Icon = meta.icon;
                const isSelected =
                  selectedElement?.type === "LANDMARK" &&
                  selectedElement.id === lm.id;
                const isDraggingLm = draggingElementId === lm.id;

                return (
                  <div
                    key={lm.id}
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedElement({ type: "LANDMARK", id: lm.id });
                    }}
                    onPointerDown={(e) =>
                      handleElementPointerDown(e, "LANDMARK", lm.id, "MOVE")
                    }
                    onPointerMove={handleElementPointerMove}
                    onPointerUp={handleElementPointerUp}
                    style={{
                      left: `${lm.x}%`,
                      top: `${lm.y}%`,
                      transform: `translate(-50%, -50%) rotate(${lm.rotation}deg)`,
                    }}
                    className={`absolute z-[15] inline-flex touch-none cursor-grab items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold shadow-sm active:cursor-grabbing ${meta.badgeClass} ${
                      isSelected ? "ring-2 ring-[#2F5D46] ring-offset-2" : ""
                    } ${isDraggingLm ? "z-30 scale-105 shadow-lg" : ""}`}
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0" />
                    <span className="whitespace-nowrap">{lm.label}</span>
                  </div>
                );
              })}

              {tables.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center p-8 text-center">
                  <QrCode className="h-10 w-10 text-zinc-300" />
                  <p className="mt-3 text-sm font-semibold text-zinc-700">
                    Your floor map is empty
                  </p>
                  <p className="mt-1 text-xs text-zinc-500">
                    Add your first table above to place it on the 2D floor plan.
                  </p>
                </div>
              ) : (
                tables.map((table) => {
                  const isDragging = draggingId === table.id;
                  const isVip = table.tableType === "VIP";
                  const tone = !table.isActive
                    ? "DISABLED"
                    : table.isReserved
                      ? "RESERVED"
                      : isVip
                        ? "VIP"
                        : "REGULAR";

                  const sizeClasses =
                    table.shape === "ROUND"
                      ? "h-24 w-24 rounded-full"
                      : table.shape === "RECTANGLE"
                        ? "h-20 w-36 rounded-2xl"
                        : "h-24 w-24 rounded-2xl";

                  const surfaceClasses =
                    tone === "DISABLED"
                      ? "border-dashed border-zinc-300 bg-zinc-100/90 text-zinc-400"
                      : tone === "RESERVED"
                        ? "border-indigo-500 bg-indigo-50/95 text-indigo-900"
                        : tone === "VIP"
                          ? "border-amber-500 bg-amber-50/95 text-amber-900"
                          : "border-zinc-200 bg-white text-zinc-900 hover:border-orange-500";

                  return (
                    <div
                      key={table.id}
                      onPointerDown={(e) => handlePointerDown(e, table)}
                      onPointerMove={handlePointerMove}
                      onPointerUp={handlePointerUp}
                      style={{
                        left: `${table.posX}%`,
                        top: `${table.posY}%`,
                      }}
                      className={`group absolute touch-none select-none cursor-grab active:cursor-grabbing ${
                        isDragging
                          ? "z-30 scale-105 transition-none"
                          : "z-10 transition-[transform,box-shadow] duration-150 hover:z-20 hover:-translate-y-0.5"
                      }`}
                    >
                      <div
                        className={`relative flex flex-col items-center justify-center border-2 p-2 text-center shadow-sm transition-shadow ${sizeClasses} ${surfaceClasses} ${
                          isDragging
                            ? "shadow-2xl ring-4 ring-orange-500/20"
                            : "group-hover:shadow-md"
                        }`}
                      >
                        {renderSeatDots(table.capacity, table.shape, tone)}

                        <div className="flex items-center gap-1">
                          {isVip && (
                            <Crown className="h-3.5 w-3.5 shrink-0 text-amber-600" />
                          )}
                          {table.isReserved && (
                            <BookmarkCheck className="h-3.5 w-3.5 shrink-0 text-indigo-600" />
                          )}
                        </div>

                        <span className="mt-0.5 max-w-full truncate px-1 text-xs font-extrabold">
                          {table.tableLabel}
                        </span>
                        <span className="text-[11px] font-medium tabular-nums opacity-75">
                          {table.capacity} seats
                        </span>

                        {table.isReserved && (
                          <span className="mt-0.5 rounded-full bg-indigo-600 px-1.5 py-0.2 text-[9px] font-bold uppercase text-white">
                            Reserved
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </section>
        )}

        {viewMode === "CARDS" && (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 print:grid-cols-2">
            {tables.map((table) => {
              const menuPath = `/m/${restaurant.slug}/${table.qrToken}`;
              const qrSrc = qrImages[table.id];

              return (
                <div
                  key={table.id}
                  onClick={() => openTableModal(table)}
                  className={`flex cursor-pointer flex-col justify-between rounded-2xl border bg-white p-5 shadow-xs transition hover:border-orange-300 break-inside-avoid ${
                    table.isActive
                      ? "border-zinc-200"
                      : "border-zinc-200 opacity-70 print:hidden"
                  }`}
                >
                  <div className="text-center">
                    <p
                      className="text-xs font-bold uppercase tracking-wider"
                      style={{ color: restaurant.accentColor }}
                    >
                      {restaurant.name}
                    </p>
                    <h3 className="mt-0.5 flex items-center justify-center gap-1.5 text-xl font-extrabold text-zinc-900">
                      {table.tableType === "VIP" && (
                        <Crown className="h-4 w-4 text-amber-500" />
                      )}
                      {table.tableLabel}
                    </h3>
                    <p className="inline-flex items-center gap-1 text-xs text-zinc-500 print:hidden">
                      <Users className="h-3 w-3" />
                      {table.capacity} seats
                    </p>

                    <div className="mx-auto my-4 flex h-44 w-44 items-center justify-center rounded-2xl border border-zinc-200 bg-white p-2">
                      {qrSrc ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={qrSrc}
                          alt={`QR code for ${table.tableLabel}`}
                          className="h-full w-full"
                        />
                      ) : (
                        <span className="text-xs text-zinc-400">
                          Generating QR...
                        </span>
                      )}
                    </div>

                    <p className="text-xs font-semibold text-zinc-700">
                      Scan to view menu &amp; order
                    </p>
                  </div>

                  <div
                    className="mt-4 grid grid-cols-2 gap-2 border-t border-zinc-100 pt-3 print:hidden"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      type="button"
                      onClick={() => downloadQr(table)}
                      disabled={!qrSrc}
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-zinc-700 hover:bg-zinc-50 disabled:opacity-50"
                    >
                      <Download className="h-3.5 w-3.5" />
                      PNG
                    </button>
                    <Link
                      href={menuPath}
                      target="_blank"
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-zinc-700 hover:bg-zinc-50"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      Preview
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      {/* Split Overlay Modal (Stitch Design) */}
      {selectedTable && (
        <div
          onClick={() => setSelectedTableId(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-900/50 p-4 backdrop-blur-[2px] animate-modal-backdrop print:hidden"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="grid max-h-[92vh] w-full max-w-3xl grid-cols-1 overflow-y-auto rounded-3xl border border-zinc-200 bg-white shadow-2xl animate-modal-pop md:grid-cols-12"
          >
            {/* Left Panel: QR Code & Actions */}
            <div className="flex flex-col items-center justify-between gap-5 border-b border-zinc-200 bg-[#FAF8F5] p-6 md:col-span-5 md:border-b-0 md:border-r">
              <div className="flex w-full items-center justify-between gap-2">
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold ${
                    selectedTable.tableType === "VIP"
                      ? "bg-amber-100 text-amber-800"
                      : "bg-white border border-zinc-200 text-zinc-800"
                  }`}
                >
                  {selectedTable.tableType === "VIP" && (
                    <Crown className="h-3.5 w-3.5" />
                  )}
                  {selectedTable.tableLabel}
                </span>
                <span className="truncate font-mono text-[11px] text-zinc-500">
                  {selectedTable.qrToken}
                </span>
              </div>

              <div className="flex flex-col items-center gap-2 rounded-2xl border border-zinc-200 bg-white p-4 shadow-xs">
                <div className="flex h-44 w-44 items-center justify-center">
                  {qrImages[selectedTable.id] ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={qrImages[selectedTable.id]}
                      alt={`QR for ${selectedTable.tableLabel}`}
                      className="h-full w-full"
                    />
                  ) : (
                    <span className="text-xs text-zinc-400">Loading QR...</span>
                  )}
                </div>
                <span className="font-mono text-[11px] text-zinc-500">
                  /m/{restaurant.slug}/...
                </span>
              </div>

              <div className="flex w-full flex-col gap-2">
                <button
                  type="button"
                  onClick={() => downloadQr(selectedTable)}
                  disabled={!qrImages[selectedTable.id]}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-zinc-900 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-zinc-800 disabled:opacity-50"
                >
                  <Download className="h-4 w-4" />
                  Download PNG
                </button>
                <Link
                  href={`/m/${restaurant.slug}/${selectedTable.qrToken}`}
                  target="_blank"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-zinc-200 bg-white px-4 py-2.5 text-xs font-semibold text-zinc-900 transition hover:border-orange-400"
                >
                  <ExternalLink className="h-4 w-4" />
                  Preview Menu
                </Link>
                <button
                  type="button"
                  onClick={() => handleRegenerateQr(selectedTable)}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-zinc-200 bg-white px-4 py-2.5 text-xs font-semibold text-rose-600 transition hover:bg-rose-50"
                >
                  <RefreshCw className="h-4 w-4" />
                  Rotate QR Token
                </button>
              </div>
            </div>

            {/* Right Panel: Table Configuration Form */}
            <form
              onSubmit={handleSaveModal}
              className="flex flex-col justify-between gap-5 p-6 md:col-span-7"
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between border-b border-zinc-200 pb-3">
                  <h3 className="text-lg font-bold text-zinc-900">
                    Edit Table Settings
                  </h3>
                  <button
                    type="button"
                    onClick={() => setSelectedTableId(null)}
                    aria-label="Close modal"
                    className="flex h-8 w-8 items-center justify-center rounded-full bg-[#F4F1EC] text-zinc-700 hover:bg-zinc-200"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <label className="block">
                    <span className="mb-1 block text-xs font-semibold text-zinc-800">
                      Table Name
                    </span>
                    <input
                      type="text"
                      required
                      value={editLabel}
                      onChange={(e) => setEditLabel(e.target.value)}
                      className="w-full rounded-xl border border-zinc-200 bg-[#FAF8F5] px-3 py-2 text-sm font-semibold outline-none focus:border-orange-500 focus:bg-white"
                    />
                  </label>
                  <label className="block">
                    <span className="mb-1 block text-xs font-semibold text-zinc-800">
                      Seats
                    </span>
                    <input
                      type="number"
                      min={1}
                      max={50}
                      value={editCapacity}
                      onChange={(e) => setEditCapacity(e.target.value)}
                      className="w-full rounded-xl border border-zinc-200 bg-[#FAF8F5] px-3 py-2 text-sm tabular-nums outline-none focus:border-orange-500 focus:bg-white"
                    />
                  </label>
                </div>

                {tables.length > 1 && (
                  <div className="rounded-xl border border-zinc-200 bg-[#FAF8F5] p-3">
                    <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-zinc-800">
                      <ArrowLeftRight className="h-3.5 w-3.5 text-[#C2410C]" />
                      Quick Swap Name With Another Table
                    </label>
                    <div className="flex gap-2">
                      <select
                        value={swapTargetId}
                        onChange={(e) => setSwapTargetId(e.target.value)}
                        className="w-full rounded-xl border border-zinc-200 bg-white px-2.5 py-1.5 text-xs outline-none"
                      >
                        <option value="">Select a table to swap with...</option>
                        {tables
                          .filter((t) => t.id !== selectedTable.id)
                          .map((t) => (
                            <option key={t.id} value={t.id}>
                              {t.tableLabel} ({t.capacity} seats)
                            </option>
                          ))}
                      </select>
                      <button
                        type="button"
                        disabled={!swapTargetId || savingModal}
                        onClick={handleSwapLabels}
                        className="shrink-0 rounded-xl bg-zinc-900 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-zinc-800 disabled:opacity-40"
                      >
                        Swap
                      </button>
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <span className="mb-1 block text-xs font-semibold text-zinc-800">
                      Table Tier
                    </span>
                    <div className="grid grid-cols-2 gap-1 rounded-xl border border-zinc-200 bg-[#F4F1EC] p-1">
                      {(["REGULAR", "VIP"] as const).map((tier) => (
                        <button
                          key={tier}
                          type="button"
                          onClick={() => setEditType(tier)}
                          className={`rounded-lg py-1.5 text-xs font-semibold transition ${
                            editType === tier
                              ? tier === "VIP"
                                ? "bg-amber-100 text-amber-800 shadow-xs"
                                : "bg-white text-zinc-900 shadow-xs"
                              : "text-zinc-500"
                          }`}
                        >
                          {tier === "VIP" ? "VIP" : "Regular"}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <span className="mb-1 block text-xs font-semibold text-zinc-800">
                      Shape
                    </span>
                    <div className="grid grid-cols-3 gap-1 rounded-xl border border-zinc-200 bg-[#F4F1EC] p-1">
                      {(
                        [
                          { val: "SQUARE", label: "Sq" },
                          { val: "ROUND", label: "Rnd" },
                          { val: "RECTANGLE", label: "Rect" },
                        ] as const
                      ).map((opt) => (
                        <button
                          key={opt.val}
                          type="button"
                          onClick={() => setEditShape(opt.val)}
                          className={`rounded-lg py-1.5 text-xs font-semibold transition ${
                            editShape === opt.val
                              ? "bg-white text-zinc-900 shadow-xs"
                              : "text-zinc-500"
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="space-y-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setEditReserved((prev) => !prev)}
                    className={`flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-xs font-semibold transition ${
                      editReserved
                        ? "border-indigo-300 bg-indigo-50 text-indigo-800"
                        : "border-zinc-200 bg-[#FAF8F5] text-zinc-800 hover:bg-[#F4F1EC]"
                    }`}
                  >
                    <span>Reserved Status</span>
                    <span>{editReserved ? "Reserved" : "Open"}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setEditActive((prev) => !prev)}
                    className={`flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-xs font-semibold transition ${
                      editActive
                        ? "border-emerald-300 bg-emerald-50 text-emerald-800"
                        : "border-zinc-200 bg-zinc-100 text-zinc-600"
                    }`}
                  >
                    <span>Table Active for Ordering</span>
                    <span>{editActive ? "Active" : "Disabled"}</span>
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between gap-3 border-t border-zinc-200 pt-4">
                <button
                  type="button"
                  onClick={() => handleDeleteTable(selectedTable)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 transition hover:bg-rose-100"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete
                </button>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedTableId(null)}
                    className="rounded-xl border border-zinc-200 bg-white px-4 py-2 text-xs font-semibold text-zinc-800 hover:bg-[#F4F1EC]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={savingModal}
                    className="rounded-xl bg-[#C2410C] px-5 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-[#EA580C] disabled:opacity-50"
                  >
                    {savingModal ? "Saving..." : "Save Table Changes"}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
