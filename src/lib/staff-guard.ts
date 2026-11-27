import { NextResponse } from "next/server";
import { getVerifiedSession, type VerifiedSession } from "./auth";
import type { StaffRole } from "./order-workflow";

export type ActiveRestaurantStaffSession = Extract<
  VerifiedSession,
  { kind: "RESTAURANT_STAFF" }
>;

export async function requireActiveRestaurantStaff(
  allowedRoles: readonly StaffRole[],
): Promise<
  | { session: ActiveRestaurantStaffSession }
  | { errorResponse: NextResponse }
> {
  const session = await getVerifiedSession();
  if (!session || session.kind !== "RESTAURANT_STAFF") {
    return {
      errorResponse: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
    };
  }
  if (!allowedRoles.includes(session.staff.role)) {
    return {
      errorResponse: NextResponse.json({ error: "Forbidden" }, { status: 403 }),
    };
  }
  if (session.restaurant.subscriptionStatus !== "ACTIVE") {
    return {
      errorResponse: NextResponse.json(
        { error: "Restaurant subscription is not active" },
        { status: 403 },
      ),
    };
  }
  return { session };
}
