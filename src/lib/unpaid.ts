/** Why a table was closed before the whole bill was paid. */
export const UNPAID_REASONS = ["GUEST_LEFT", "FREE", "OTHER"] as const;
export type UnpaidReason = (typeof UNPAID_REASONS)[number];

/** How a guest can pay the waiter directly. */
export const TAKEN_METHODS = ["PHYSICAL_CASH", "PHYSICAL_CARD", "ONLINE_MFS"] as const;
export type TakenMethod = (typeof TAKEN_METHODS)[number];
