import { NextResponse } from "next/server";
import { getWaiterBoardData } from "@/lib/staff-board-data";
import { requireActiveRestaurantStaff } from "@/lib/staff-guard";

export async function GET() {
  const auth = await requireActiveRestaurantStaff(["OWNER", "MANAGER", "WAITER"]);
  if ("errorResponse" in auth) return auth.errorResponse;

  const board = await getWaiterBoardData(auth.session.restaurant.id);
  return NextResponse.json(board);
}
