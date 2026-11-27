import { describe, expect, it } from "vitest";
import {
  canRolePerformOrderAction,
  canTransitionOrderStatus,
  getOrderProgressStep,
} from "../order-workflow";
import {
  kitchenToggleItemSchema,
  resolveWaiterCallSchema,
  staffOrderActionSchema,
} from "../validation";

describe("Step 4 order workflow, roles, and validation", () => {
  it("enforces valid order state transitions across Waiter and Kitchen flow", () => {
    expect(canTransitionOrderStatus("PENDING_CONFIRMATION", "CONFIRMED")).toBe(
      true,
    );
    expect(canTransitionOrderStatus("PENDING_CONFIRMATION", "CANCELLED")).toBe(
      true,
    );
    expect(canTransitionOrderStatus("PENDING_CONFIRMATION", "PREPARING")).toBe(
      false,
    );

    expect(canTransitionOrderStatus("CONFIRMED", "PREPARING")).toBe(true);
    expect(canTransitionOrderStatus("CONFIRMED", "SERVED")).toBe(false);

    expect(canTransitionOrderStatus("PREPARING", "READY")).toBe(true);
    expect(canTransitionOrderStatus("READY", "SERVED")).toBe(true);
    expect(canTransitionOrderStatus("SERVED", "READY")).toBe(false);
    expect(canTransitionOrderStatus("CANCELLED", "CONFIRMED")).toBe(false);
  });

  it("enforces role boundaries for Waiter, Kitchen, and Manager/Owner", () => {
    expect(canRolePerformOrderAction("WAITER", "CONFIRMED")).toBe(true);
    expect(canRolePerformOrderAction("WAITER", "SERVED")).toBe(true);
    expect(canRolePerformOrderAction("WAITER", "PREPARING")).toBe(false);
    expect(canRolePerformOrderAction("WAITER", "READY")).toBe(false);

    expect(canRolePerformOrderAction("KITCHEN", "PREPARING")).toBe(true);
    expect(canRolePerformOrderAction("KITCHEN", "READY")).toBe(true);
    expect(canRolePerformOrderAction("KITCHEN", "CONFIRMED")).toBe(false);
    expect(canRolePerformOrderAction("KITCHEN", "SERVED")).toBe(false);

    expect(canRolePerformOrderAction("MANAGER", "CONFIRMED")).toBe(true);
    expect(canRolePerformOrderAction("OWNER", "READY")).toBe(true);
  });

  it("maps order statuses to customer progress steps", () => {
    expect(getOrderProgressStep("PENDING_CONFIRMATION")).toBe(0);
    expect(getOrderProgressStep("CONFIRMED")).toBe(1);
    expect(getOrderProgressStep("PREPARING")).toBe(2);
    expect(getOrderProgressStep("READY")).toBe(3);
    expect(getOrderProgressStep("SERVED")).toBe(4);
    expect(getOrderProgressStep("CANCELLED")).toBe(-1);
  });

  it("validates Step 4 order, waiter call, and 86 toggle schemas", () => {
    expect(
      staffOrderActionSchema.safeParse({
        status: "CONFIRMED",
        estimatedPrepMins: 15,
      }).success,
    ).toBe(true);
    expect(
      staffOrderActionSchema.safeParse({
        status: "CONFIRMED",
        estimatedPrepMins: 0,
      }).success,
    ).toBe(false);

    expect(
      resolveWaiterCallSchema.safeParse({ status: "RESOLVED" }).success,
    ).toBe(true);
    expect(
      resolveWaiterCallSchema.safeParse({ status: "INVALID" }).success,
    ).toBe(false);

    expect(
      kitchenToggleItemSchema.safeParse({ isAvailable: false }).success,
    ).toBe(true);
  });
});
