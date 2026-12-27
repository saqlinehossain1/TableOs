export type FloorShape =
  | "RECTANGLE"
  | "L_SHAPE"
  | "L_SHAPE_RIGHT"
  | "U_SHAPE"
  | "OPEN_STUDIO";

export type LandmarkKind =
  | "ENTRANCE"
  | "KITCHEN"
  | "CASHIER"
  | "BAR"
  | "RESTROOM";

export type FloorLandmark = {
  id: string;
  kind: LandmarkKind;
  label: string;
  x: number;
  y: number;
  rotation: number;
};

export type PartitionKind = "WALL" | "GLASS" | "ROOM_ZONE";

export type FloorPartition = {
  id: string;
  kind: PartitionKind;
  label: string;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
};

export type FloorLayoutData = {
  floorShape: FloorShape;
  snapToGrid: boolean;
  landmarks: FloorLandmark[];
  partitions: FloorPartition[];
};

export const DEFAULT_FLOOR_LAYOUT: FloorLayoutData = {
  floorShape: "RECTANGLE",
  snapToGrid: true,
  landmarks: [
    {
      id: "lm-entrance",
      kind: "ENTRANCE",
      label: "Main Entrance",
      x: 12,
      y: 7,
      rotation: 0,
    },
    {
      id: "lm-cashier",
      kind: "CASHIER",
      label: "Cashier / Counter",
      x: 86,
      y: 7,
      rotation: 0,
    },
    {
      id: "lm-kitchen",
      kind: "KITCHEN",
      label: "Kitchen Pass",
      x: 50,
      y: 92,
      rotation: 0,
    },
  ],
  partitions: [],
};

export function normalizeFloorLayout(
  raw: Partial<FloorLayoutData> | null | undefined,
): FloorLayoutData {
  if (!raw) {
    return DEFAULT_FLOOR_LAYOUT;
  }
  return {
    floorShape: raw.floorShape ?? "RECTANGLE",
    snapToGrid: raw.snapToGrid ?? true,
    landmarks: Array.isArray(raw.landmarks)
      ? raw.landmarks
      : DEFAULT_FLOOR_LAYOUT.landmarks,
    partitions: Array.isArray(raw.partitions) ? raw.partitions : [],
  };
}
