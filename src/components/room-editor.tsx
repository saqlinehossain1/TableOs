"use client";

import { Columns2, Minus, RotateCw, Square, Trash2, X } from "lucide-react";
import { ActionBar, useAdmin } from "@/components/admin-shell";
import { PART_ICONS } from "@/components/floor-canvas";
import {
  Field,
  SwitchRow,
} from "@/components/ui/admin-parts";
import { Choices, Stepper } from "@/components/ui/app-kit";
import type {
  FloorLayoutData,
  FloorShape,
  LandmarkKind,
  PartitionKind,
} from "@/lib/floor-layout";

const SHAPES: FloorShape[] = [
  "RECTANGLE",
  "L_SHAPE",
  "L_SHAPE_RIGHT",
  "U_SHAPE",
  "OPEN_STUDIO",
];
const LANDMARKS = Object.keys(PART_ICONS) as LandmarkKind[];
const PARTITIONS: { kind: PartitionKind; icon: typeof Minus }[] = [
  { kind: "WALL", icon: Minus },
  { kind: "GLASS", icon: Columns2 },
  { kind: "ROOM_ZONE", icon: Square },
];
// Limits of the floor-layout API.
const MAX_LANDMARKS = 24;
const MAX_PARTITIONS = 40;

type PartPatch = { label?: string; rotation?: number; width?: number; height?: number };

const newId = (kind: string) => `${kind.toLowerCase()}-${Date.now().toString(36)}`;

/** Shape of the room and what can be put in it. */
export function RoomTools({
  layout,
  onSave,
  onSelect,
  onReset,
}: {
  layout: FloorLayoutData;
  onSave: (layout: FloorLayoutData) => void;
  onSelect: (id: string) => void;
  onReset: () => void;
}) {
  const { t } = useAdmin();
  const words = t.tables;

  function addLandmark(kind: LandmarkKind) {
    const id = newId(kind);
    onSave({
      ...layout,
      landmarks: [
        ...layout.landmarks,
        { id, kind, label: words.parts[kind], x: 50, y: 22, rotation: 0 },
      ],
    });
    onSelect(id);
  }

  function addPartition(kind: PartitionKind) {
    const id = newId(kind);
    const place =
      kind === "ROOM_ZONE"
        ? { x: 10, y: 18, width: 32, height: 34 }
        : { x: 34, y: 44, width: 26, height: 2.5 };
    onSave({
      ...layout,
      partitions: [
        ...layout.partitions,
        { id, kind, label: words.parts[kind], ...place, rotation: 0 },
      ],
    });
    onSelect(id);
  }

  return (
    <div className="space-y-4">
      <Choices
        showLabel
        label={words.roomShape}
        value={layout.floorShape}
        onChange={(floorShape) => onSave({ ...layout, floorShape })}
        options={SHAPES.map((id) => ({ id, label: words.floorShapes[id] }))}
      />
      <div role="group" aria-label={words.addPart}>
        <p className="mb-1 font-semibold">{words.addPart}</p>
        <div className="flex flex-wrap gap-2">
          {LANDMARKS.map((kind) => {
            const Icon = PART_ICONS[kind];
            return (
              <button
                key={kind}
                type="button"
                disabled={layout.landmarks.length >= MAX_LANDMARKS}
                onClick={() => addLandmark(kind)}
                className="ui-choice inline-flex items-center gap-2"
              >
                <Icon aria-hidden className="h-4 w-4" />
                {words.parts[kind]}
              </button>
            );
          })}
          {PARTITIONS.map(({ kind, icon: Icon }) => (
            <button
              key={kind}
              type="button"
              disabled={layout.partitions.length >= MAX_PARTITIONS}
              onClick={() => addPartition(kind)}
              className="ui-choice inline-flex items-center gap-2"
            >
              <Icon aria-hidden className="h-4 w-4" />
              {words.parts[kind]}
            </button>
          ))}
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-x-8 gap-y-2">
        <SwitchRow
          label={words.snap}
          checked={layout.snapToGrid}
          onChange={(snapToGrid) => onSave({ ...layout, snapToGrid })}
        />
        <button
          type="button"
          onClick={onReset}
          className="min-h-11 font-semibold underline underline-offset-4"
        >
          {words.roomReset}
        </button>
      </div>
    </div>
  );
}

/** Name, size and removal of the chosen part. Stays in reach while the plan scrolls. */
export function PartBar({
  layout,
  selected,
  onChange,
  onSave,
  onClose,
}: {
  layout: FloorLayoutData;
  selected: string;
  /** Shows a change without saving it yet. */
  onChange: (layout: FloorLayoutData) => void;
  onSave: (layout: FloorLayoutData) => void;
  onClose: () => void;
}) {
  const { t, common } = useAdmin();
  const words = t.tables;
  const landmark = layout.landmarks.find((part) => part.id === selected);
  const partition = layout.partitions.find((part) => part.id === selected);
  const part = landmark ?? partition;
  if (!part) return null;

  const patched = (patch: PartPatch): FloorLayoutData =>
    landmark
      ? {
          ...layout,
          landmarks: layout.landmarks.map((other) =>
            other.id === selected ? { ...other, ...patch } : other,
          ),
        }
      : {
          ...layout,
          partitions: layout.partitions.map((other) =>
            other.id === selected ? { ...other, ...patch } : other,
          ),
        };

  function rotate() {
    if (landmark) return onSave(patched({ rotation: (landmark.rotation + 90) % 360 }));
    if (!partition) return;
    const { kind, x, y } = partition;
    // The room is wider than it is tall, so a wall needs other numbers to keep its length.
    const width = kind === "ROOM_ZONE" ? partition.height : Math.round(partition.height * 1.6);
    const height = kind === "ROOM_ZONE" ? partition.width : Math.round(partition.width * 0.6);
    onSave(
      patched({
        width: Math.max(2, Math.min(98 - x, width)),
        height: Math.max(2, Math.min(98 - y, height)),
      }),
    );
  }

  return (
    <ActionBar className="max-w-3xl items-end">
      <Field label={words.partName} className="flex-[1_1_11rem]">
        <input
          maxLength={40}
          value={part.label}
          onChange={(event) => onChange(patched({ label: event.target.value }))}
          onBlur={(event) => {
            const label = event.target.value.trim();
            // A sign without a name is not accepted, so it gets its usual one back.
            onSave(patched({ label: label || (landmark ? words.parts[part.kind] : "") }));
          }}
          className="ui-input"
        />
      </Field>
      {partition && (
        <>
          <SizeStepper
            label={words.width}
            less={words.narrower}
            more={words.wider}
            value={partition.width}
            max={98 - partition.x}
            onChange={(width) => onSave(patched({ width }))}
          />
          <SizeStepper
            label={words.height}
            less={words.shorter}
            more={words.taller}
            value={partition.height}
            max={98 - partition.y}
            onChange={(height) => onSave(patched({ height }))}
          />
        </>
      )}
      <div className="flex gap-2">
        <button
          type="button"
          onClick={rotate}
          aria-label={words.rotate}
          title={words.rotate}
          className="ui-button is-icon"
        >
          <RotateCw aria-hidden className="h-5 w-5" />
        </button>
        <button
          type="button"
          onClick={() => {
            onSave({
              ...layout,
              landmarks: layout.landmarks.filter((other) => other.id !== selected),
              partitions: layout.partitions.filter((other) => other.id !== selected),
            });
            onClose();
          }}
          aria-label={t.remove}
          title={t.remove}
          className="ui-button is-icon text-(--danger-text)!"
        >
          <Trash2 aria-hidden className="h-5 w-5" />
        </button>
        <button
          type="button"
          onClick={onClose}
          aria-label={common.close}
          title={common.close}
          className="ui-button is-icon"
        >
          <X aria-hidden className="h-5 w-5" />
        </button>
      </div>
    </ActionBar>
  );
}

function SizeStepper({
  label,
  less,
  more,
  value,
  max,
  onChange,
}: {
  label: string;
  less: string;
  more: string;
  value: number;
  max: number;
  onChange: (next: number) => void;
}) {
  return (
    <div>
      <p className="mb-1 font-semibold">{label}</p>
      <Stepper
        label={label}
        decreaseLabel={less}
        increaseLabel={more}
        value={Math.round(value)}
        min={2}
        max={Math.floor(max)}
        onChange={onChange}
      />
    </div>
  );
}
