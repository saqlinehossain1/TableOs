import { and, desc, eq, gte, lt } from "drizzle-orm";
import { getDb } from "@/db";
import {
  payments,
  restaurantTables,
  staffMembers,
  unpaidClosings,
} from "@/db/schema";

export type SalesPeriod = "day" | "month" | "all";

export type SalesPaymentRowDTO = {
  id: string;
  tableLabel: string;
  method: string;
  /** Below zero when the money was given back to the guest. */
  amount: number;
  gatewayRef: string | null;
  confirmedByName: string;
  paidAt: string;
};

export type UnpaidClosingDTO = {
  id: string;
  tableLabel: string;
  amount: number;
  reason: string;
  staffName: string;
  closedAt: string;
};

export type SalesDailyPoint = {
  dateKey: string;
  label: string;
  total: number;
  count: number;
};

export type RestaurantSalesReport = {
  period: SalesPeriod;
  filterValue: string;
  totalSales: number;
  paidTransactionsCount: number;
  averageTicket: number;
  byMethod: {
    PHYSICAL_CASH: { total: number; count: number };
    PHYSICAL_CARD: { total: number; count: number };
    ONLINE_MFS: { total: number; count: number };
    ONLINE_CARD: { total: number; count: number };
  };
  dailyTrend: SalesDailyPoint[];
  recentPaidPayments: SalesPaymentRowDTO[];
  /** Tables closed before the whole bill was paid. Never part of the sales. */
  unpaid: { total: number; count: number; closings: UnpaidClosingDTO[] };
};

export function resolvePeriodBounds(
  period: SalesPeriod,
  filterValue?: string,
): { start: Date | null; end: Date | null; normalizedFilter: string } {
  const now = new Date();

  if (period === "day") {
    const fallbackDay = now.toISOString().slice(0, 10);
    const dayStr =
      filterValue && /^2\d{3}-\d{2}-\d{2}$/.test(filterValue)
        ? filterValue
        : fallbackDay;
    const start = new Date(`${dayStr}T00:00:00.000Z`);
    if (Number.isNaN(start.getTime())) {
      const safeStart = new Date(`${fallbackDay}T00:00:00.000Z`);
      const safeEnd = new Date(safeStart);
      safeEnd.setUTCDate(safeEnd.getUTCDate() + 1);
      return { start: safeStart, end: safeEnd, normalizedFilter: fallbackDay };
    }
    const end = new Date(start);
    end.setUTCDate(end.getUTCDate() + 1);
    return { start, end, normalizedFilter: dayStr };
  }

  if (period === "month") {
    const fallbackMonth = now.toISOString().slice(0, 7);
    const monthStr =
      filterValue && /^2\d{3}-(0[1-9]|1[0-2])$/.test(filterValue)
        ? filterValue
        : fallbackMonth;
    const [yearRaw, monRaw] = monthStr.split("-").map(Number);
    const start = new Date(Date.UTC(yearRaw, monRaw - 1, 1, 0, 0, 0, 0));
    if (Number.isNaN(start.getTime())) {
      const [fy, fm] = fallbackMonth.split("-").map(Number);
      const safeStart = new Date(Date.UTC(fy, fm - 1, 1));
      const safeEnd = new Date(Date.UTC(fy, fm, 1));
      return { start: safeStart, end: safeEnd, normalizedFilter: fallbackMonth };
    }
    const end = new Date(Date.UTC(yearRaw, monRaw, 1, 0, 0, 0, 0));
    return { start, end, normalizedFilter: monthStr };
  }

  return { start: null, end: null, normalizedFilter: "all" };
}

export function aggregatePaidPaymentsReport(
  rows: {
    id: string;
    tableLabel: string;
    method: string;
    amount: number;
    gatewayRef: string | null;
    confirmedByName: string;
    paidAt: Date;
  }[],
  period: SalesPeriod,
  normalizedFilter: string,
): Omit<RestaurantSalesReport, "unpaid"> {
  const byMethod = {
    PHYSICAL_CASH: { total: 0, count: 0 },
    PHYSICAL_CARD: { total: 0, count: 0 },
    ONLINE_MFS: { total: 0, count: 0 },
    ONLINE_CARD: { total: 0, count: 0 },
  };

  let totalSales = 0;
  let paidTransactionsCount = 0;
  const trendMap = new Map<string, { total: number; count: number }>();

  for (const row of rows) {
    // Money given back lowers the sales, but it is not one more paid bill.
    const bills = row.amount > 0 ? 1 : 0;
    paidTransactionsCount += bills;
    totalSales += row.amount;
    if (row.method in byMethod) {
      const bucket = byMethod[row.method as keyof typeof byMethod];
      bucket.total = Math.round((bucket.total + row.amount) * 100) / 100;
      bucket.count += bills;
    }

    const dateKey = row.paidAt.toISOString().slice(0, 10);
    const prev = trendMap.get(dateKey) || { total: 0, count: 0 };
    trendMap.set(dateKey, {
      total: Math.round((prev.total + row.amount) * 100) / 100,
      count: prev.count + bills,
    });
  }

  totalSales = Math.round(totalSales * 100) / 100;
  const averageTicket =
    paidTransactionsCount > 0
      ? Math.round((totalSales / paidTransactionsCount) * 100) / 100
      : 0;

  const dailyTrend: SalesDailyPoint[] = Array.from(trendMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .slice(-14)
    .map(([dateKey, stats]) => ({
      dateKey,
      label: dateKey.slice(5),
      total: stats.total,
      count: stats.count,
    }));

  return {
    period,
    filterValue: normalizedFilter,
    totalSales,
    paidTransactionsCount,
    averageTicket,
    byMethod,
    dailyTrend,
    recentPaidPayments: rows.slice(0, 40).map((r) => ({
      id: r.id,
      tableLabel: r.tableLabel,
      method: r.method,
      amount: r.amount,
      gatewayRef: r.gatewayRef,
      confirmedByName: r.confirmedByName,
      paidAt: r.paidAt.toISOString(),
    })),
  };
}

/**
 * Computes restaurant revenue strictly from confirmed PAID payments.
 * Unpaid or pending orders never inflate these totals.
 */
export async function getRestaurantSalesReport(
  restaurantId: string,
  period: SalesPeriod,
  filterValue?: string,
): Promise<RestaurantSalesReport> {
  const db = getDb();
  const { start, end, normalizedFilter } = resolvePeriodBounds(
    period,
    filterValue,
  );

  const conditions = [
    eq(payments.restaurantId, restaurantId),
    eq(payments.status, "PAID"),
  ];
  if (start && end) {
    conditions.push(gte(payments.paidAt, start));
    conditions.push(lt(payments.paidAt, end));
  }

  const unpaidConditions = [eq(unpaidClosings.restaurantId, restaurantId)];
  if (start && end) {
    unpaidConditions.push(gte(unpaidClosings.createdAt, start));
    unpaidConditions.push(lt(unpaidClosings.createdAt, end));
  }
  const unpaidRows = await db
    .select({
      id: unpaidClosings.id,
      tableLabel: restaurantTables.tableLabel,
      amount: unpaidClosings.amount,
      reason: unpaidClosings.reason,
      staffName: staffMembers.name,
      closedAt: unpaidClosings.createdAt,
    })
    .from(unpaidClosings)
    .innerJoin(restaurantTables, eq(unpaidClosings.tableId, restaurantTables.id))
    .leftJoin(staffMembers, eq(unpaidClosings.staffId, staffMembers.id))
    .where(and(...unpaidConditions))
    .orderBy(desc(unpaidClosings.createdAt));

  const paidRows = await db
    .select({
      id: payments.id,
      method: payments.method,
      amount: payments.amount,
      gatewayRef: payments.gatewayRef,
      paidAt: payments.paidAt,
      createdAt: payments.createdAt,
      tableLabel: restaurantTables.tableLabel,
      confirmedByName: staffMembers.name,
    })
    .from(payments)
    .leftJoin(restaurantTables, eq(payments.tableId, restaurantTables.id))
    .leftJoin(staffMembers, eq(payments.confirmedByStaffId, staffMembers.id))
    .where(and(...conditions))
    .orderBy(desc(payments.paidAt), desc(payments.createdAt));

  const paid = aggregatePaidPaymentsReport(
    paidRows.map((row) => ({
      id: row.id,
      tableLabel: row.tableLabel || "Table",
      method: row.method,
      amount: Number(row.amount),
      gatewayRef: row.gatewayRef,
      confirmedByName: row.confirmedByName || "Staff",
      paidAt: row.paidAt || row.createdAt,
    })),
    period,
    normalizedFilter,
  );

  return {
    ...paid,
    unpaid: {
      total:
        Math.round(
          unpaidRows.reduce((sum, row) => sum + Number(row.amount), 0) * 100,
        ) / 100,
      count: unpaidRows.length,
      closings: unpaidRows.slice(0, 40).map((row) => ({
        ...row,
        amount: Number(row.amount),
        staffName: row.staffName || "Staff",
        closedAt: row.closedAt.toISOString(),
      })),
    },
  };
}
