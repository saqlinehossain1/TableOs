import { NextResponse } from "next/server";
import { getKitchenBoardData } from "@/lib/staff-board-data";
import { requireActiveRestaurantStaff } from "@/lib/staff-guard";

export async function GET() {
  const auth = await requireActiveRestaurantStaff(["OWNER", "MANAGER", "KITCHEN"]);
  if ("errorResponse" in auth) return auth.errorResponse;

  const board = await getKitchenBoardData(auth.session.restaurant.id);
  return NextResponse.json(board);
}
