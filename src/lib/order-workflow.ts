export type OrderStatus =
  | "PENDING_CONFIRMATION"
  | "CONFIRMED"
  | "PREPARING"
  | "READY"
  | "SERVED"
  | "CANCELLED";

export type StaffRole = "OWNER" | "MANAGER" | "WAITER" | "KITCHEN";

const ALLOWED_TRANSITIONS: Record<OrderStatus, readonly OrderStatus[]> = {
  PENDING_CONFIRMATION: ["CONFIRMED", "CANCELLED"],
  CONFIRMED: ["PREPARING", "CANCELLED"],
  PREPARING: ["READY", "CANCELLED"],
  READY: ["SERVED"],
  SERVED: [],
  CANCELLED: [],
};

const ROLE_ALLOWED_TARGET_STATUSES: Record<StaffRole, readonly OrderStatus[]> = {
  OWNER: ["CONFIRMED", "PREPARING", "READY", "SERVED", "CANCELLED"],
  MANAGER: ["CONFIRMED", "PREPARING", "READY", "SERVED", "CANCELLED"],
  WAITER: ["CONFIRMED", "SERVED", "CANCELLED"],
  KITCHEN: ["PREPARING", "READY", "CANCELLED"],
};

export function isOrderStatus(value: string): value is OrderStatus {
  return (
    value === "PENDING_CONFIRMATION" ||
    value === "CONFIRMED" ||
    value === "PREPARING" ||
    value === "READY" ||
    value === "SERVED" ||
    value === "CANCELLED"
  );
}

export function canTransitionOrderStatus(
  fromStatus: string,
  toStatus: OrderStatus,
): boolean {
  if (!isOrderStatus(fromStatus)) return false;
  return ALLOWED_TRANSITIONS[fromStatus].includes(toStatus);
}

export function canRolePerformOrderAction(
  role: StaffRole,
  targetStatus: OrderStatus,
): boolean {
  return ROLE_ALLOWED_TARGET_STATUSES[role].includes(targetStatus);
}

export function getOrderProgressStep(status: string): number {
  switch (status) {
    case "PENDING_CONFIRMATION":
      return 0;
    case "CONFIRMED":
      return 1;
    case "PREPARING":
      return 2;
    case "READY":
      return 3;
    case "SERVED":
      return 4;
    default:
      return -1;
  }
}
