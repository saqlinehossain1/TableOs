import { NextResponse } from "next/server";
import { requireActiveRestaurantAdmin } from "@/lib/admin-guard";
import { getRestaurantSalesReport, type SalesPeriod } from "@/lib/sales-analytics";

export async function GET(request: Request) {
  const auth = await requireActiveRestaurantAdmin();
  if ("errorResponse" in auth) return auth.errorResponse;

  const { searchParams } = new URL(request.url);
  const rawPeriod = searchParams.get("period") || "day";
  const period: SalesPeriod =
    rawPeriod === "month" || rawPeriod === "all" ? rawPeriod : "day";
  const filterValue = searchParams.get("value") || undefined;

  const report = await getRestaurantSalesReport(
    auth.session.restaurant.id,
    period,
    filterValue,
  );

  return NextResponse.json({ report });
}
