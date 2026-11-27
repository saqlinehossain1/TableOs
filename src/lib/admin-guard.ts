import { NextResponse } from "next/server";
import { getVerifiedSession, type VerifiedSession } from "./auth";

export type ActiveAdminSession = Extract<
  VerifiedSession,
  { kind: "RESTAURANT_STAFF" }
>;

export async function requireActiveRestaurantAdmin(): Promise<
  | { session: ActiveAdminSession }
  | { errorResponse: NextResponse }
> {
  const session = await getVerifiedSession();
  if (!session || session.kind !== "RESTAURANT_STAFF") {
    return {
      errorResponse: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
    };
  }
  if (session.staff.role !== "OWNER" && session.staff.role !== "MANAGER") {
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
