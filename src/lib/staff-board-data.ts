import { and, asc, desc, eq, inArray, ne } from "drizzle-orm";
import { getDb } from "@/db";
import {
  menuCategories,
  menuItems,
  orderItems,
  orders,
  payments,
  restaurantTables,
  tableSessions,
  waiterCalls,
} from "@/db/schema";
import { calculateSessionBill } from "@/lib/guest-experience";

export type BoardOrderItemDTO = {
  id: string;
  nameSnapshot: string;
  variantNameSnapshot: string | null;
  unitPriceSnapshot: number;
  quantity: number;
  specialInstructions: string;
};

export type BoardOrderDTO = {
  id: string;
  tableId: string;
  tableLabel: string;
  tableType: string;
  tableSessionId: string;
  orderNumber: number;
  status: string;
  estimatedPrepMins: number | null;
  confirmedAt: string | null;
  readyAt: string | null;
  notes: string;
  subtotal: number;
  taxAmount: number;
  totalAmount: number;
  createdAt: string;
  items: BoardOrderItemDTO[];
};

export type BoardWaiterCallDTO = {
  id: string;
  tableId: string;
  tableLabel: string;
  tableType: string;
  tableSessionId: string;
  callType: string;
  status: string;
  note: string | null;
  createdAt: string;
};

export type BoardPaymentDTO = {
  id: string;
  tableId: string;
  tableLabel: string;
  tableType: string;
  tableSessionId: string;
  method: string;
  status: string;
  amount: number;
  gatewayRef: string | null;
  createdAt: string;
  paidAt: string | null;
};

export type BoardTableDTO = {
  id: string;
  tableLabel: string;
  capacity: number;
  posX: number;
  posY: number;
  tableType: string;
  shape: string;
  isReserved: boolean;
  activeSession: {
    id: string;
    status: string;
    startedAt: string;
  } | null;
  pendingCount: number;
  preparingCount: number;
  readyCount: number;
  openCallCount: number;
  totalBillAmount: number;
  /** Left to pay, without what a guest already asked to pay. */
  dueAmount: number;
  /**
   * What stays unpaid if the table is closed now. Unfinished orders are not
   * billed. Below zero when the guest has paid for food that is not there yet.
   */
  unpaidAtClose: number;
  /** What the waiter still has to give back to the guest. */
  refundDue: number;
  latestPayment: BoardPaymentDTO | null;
  orders: BoardOrderDTO[];
};

export type WaiterBoardData = {
  serverTime: string;
  tables: BoardTableDTO[];
  pendingOrders: BoardOrderDTO[];
  readyOrders: BoardOrderDTO[];
  activeOrders: BoardOrderDTO[];
  waiterCalls: BoardWaiterCallDTO[];
  pendingPayments: BoardPaymentDTO[];
};

export type KitchenMenuStockItemDTO = {
  id: string;
  name: string;
  categoryName: string;
  isAvailable: boolean;
};

export type KitchenBoardData = {
  serverTime: string;
  confirmedOrders: BoardOrderDTO[];
  preparingOrders: BoardOrderDTO[];
  readyOrders: BoardOrderDTO[];
  recentlyServedOrders: BoardOrderDTO[];
  menuStockItems: KitchenMenuStockItemDTO[];
};

async function fetchOrderItemsMap(orderIds: string[]) {
  if (orderIds.length === 0) {
    return new Map<string, BoardOrderItemDTO[]>();
  }
  const db = getDb();
  const rows = await db
    .select()
    .from(orderItems)
    .where(inArray(orderItems.orderId, orderIds))
    .orderBy(asc(orderItems.id));

  const map = new Map<string, BoardOrderItemDTO[]>();
  for (const row of rows) {
    const list = map.get(row.orderId) || [];
    list.push({
      id: row.id,
      nameSnapshot: row.nameSnapshot,
      variantNameSnapshot: row.variantNameSnapshot,
      unitPriceSnapshot: Number(row.unitPriceSnapshot),
      quantity: row.quantity,
      specialInstructions: row.specialInstructions,
    });
    map.set(row.orderId, list);
  }
  return map;
}

export async function getWaiterBoardData(
  restaurantId: string,
): Promise<WaiterBoardData> {
  const db = getDb();

  const [tables, activeSessions, openCalls] = await Promise.all([
    db
      .select()
      .from(restaurantTables)
      .where(
        and(
          eq(restaurantTables.restaurantId, restaurantId),
          eq(restaurantTables.isActive, true),
        ),
      )
      .orderBy(asc(restaurantTables.createdAt)),
    db
      .select()
      .from(tableSessions)
      .where(
        and(
          eq(tableSessions.restaurantId, restaurantId),
          ne(tableSessions.status, "CLOSED"),
        ),
      ),
    db
      .select()
      .from(waiterCalls)
      .where(
        and(
          eq(waiterCalls.restaurantId, restaurantId),
          ne(waiterCalls.status, "RESOLVED"),
        ),
      )
      .orderBy(asc(waiterCalls.createdAt)),
  ]);

  const tableById = new Map(tables.map((t) => [t.id, t]));
  const sessionByTableId = new Map(activeSessions.map((s) => [s.tableId, s]));
  const activeSessionIds = activeSessions.map((s) => s.id);

  const [sessionOrders, sessionPayments] =
    activeSessionIds.length > 0
      ? await Promise.all([
          db
            .select()
            .from(orders)
            .where(
              and(
                eq(orders.restaurantId, restaurantId),
                inArray(orders.tableSessionId, activeSessionIds),
              ),
            )
            .orderBy(asc(orders.createdAt)),
          db
            .select()
            .from(payments)
            .where(
              and(
                eq(payments.restaurantId, restaurantId),
                inArray(payments.tableSessionId, activeSessionIds),
              ),
            )
            .orderBy(desc(payments.createdAt)),
        ])
      : [[], []];

  const itemsByOrder = await fetchOrderItemsMap(sessionOrders.map((o) => o.id));

  const serializedPayments: BoardPaymentDTO[] = sessionPayments.map((p) => {
    const t = tableById.get(p.tableId);
    return {
      id: p.id,
      tableId: p.tableId,
      tableLabel: t?.tableLabel || "Table",
      tableType: t?.tableType || "REGULAR",
      tableSessionId: p.tableSessionId,
      method: p.method,
      status: p.status,
      amount: Number(p.amount),
      gatewayRef: p.gatewayRef,
      createdAt: p.createdAt.toISOString(),
      paidAt: p.paidAt ? p.paidAt.toISOString() : null,
    };
  });

  const latestPaymentBySessionId = new Map<string, BoardPaymentDTO>();
  for (const p of serializedPayments) {
    if (!latestPaymentBySessionId.has(p.tableSessionId)) {
      latestPaymentBySessionId.set(p.tableSessionId, p);
    }
  }

  const serializedOrders: BoardOrderDTO[] = sessionOrders.map((o) => {
    const t = tableById.get(o.tableId);
    return {
      id: o.id,
      tableId: o.tableId,
      tableLabel: t?.tableLabel || "Table",
      tableType: t?.tableType || "REGULAR",
      tableSessionId: o.tableSessionId,
      orderNumber: o.orderNumber,
      status: o.status,
      estimatedPrepMins: o.estimatedPrepMins,
      confirmedAt: o.confirmedAt ? o.confirmedAt.toISOString() : null,
      readyAt: o.readyAt ? o.readyAt.toISOString() : null,
      notes: o.notes,
      subtotal: Number(o.subtotal),
      taxAmount: Number(o.taxAmount),
      totalAmount: Number(o.totalAmount),
      createdAt: o.createdAt.toISOString(),
      items: itemsByOrder.get(o.id) || [],
    };
  });

  const ordersBySessionId = new Map<string, BoardOrderDTO[]>();
  for (const order of serializedOrders) {
    const list = ordersBySessionId.get(order.tableSessionId) || [];
    list.push(order);
    ordersBySessionId.set(order.tableSessionId, list);
  }

  const openCallsByTableId = new Map<string, number>();
  const serializedCalls: BoardWaiterCallDTO[] = openCalls.map((call) => {
    const t = tableById.get(call.tableId);
    openCallsByTableId.set(
      call.tableId,
      (openCallsByTableId.get(call.tableId) || 0) + 1,
    );
    return {
      id: call.id,
      tableId: call.tableId,
      tableLabel: t?.tableLabel || "Table",
      tableType: t?.tableType || "REGULAR",
      tableSessionId: call.tableSessionId,
      callType: call.callType,
      status: call.status,
      note: call.note,
      createdAt: call.createdAt.toISOString(),
    };
  });

  const boardTables: BoardTableDTO[] = tables.map((table) => {
    const session = sessionByTableId.get(table.id) || null;
    const tOrders = session ? ordersBySessionId.get(session.id) || [] : [];
    const tPayments = session
      ? serializedPayments.filter((p) => p.tableSessionId === session.id)
      : [];
    const bill = calculateSessionBill(tOrders, tPayments);
    const billAtClose = calculateSessionBill(
      tOrders.filter((o) => o.status === "READY" || o.status === "SERVED"),
      tPayments,
    );

    return {
      id: table.id,
      tableLabel: table.tableLabel,
      capacity: table.capacity,
      posX: table.posX,
      posY: table.posY,
      tableType: table.tableType,
      shape: table.shape,
      isReserved: table.isReserved,
      activeSession: session
        ? {
            id: session.id,
            status: session.status,
            startedAt: session.startedAt.toISOString(),
          }
        : null,
      pendingCount: tOrders.filter((o) => o.status === "PENDING_CONFIRMATION")
        .length,
      preparingCount: tOrders.filter(
        (o) => o.status === "CONFIRMED" || o.status === "PREPARING",
      ).length,
      readyCount: tOrders.filter((o) => o.status === "READY").length,
      openCallCount: openCallsByTableId.get(table.id) || 0,
      totalBillAmount: bill.totalAmount,
      dueAmount: bill.availableToRequest,
      unpaidAtClose:
        Math.round((billAtClose.totalAmount - billAtClose.paidAmount) * 100) / 100,
      refundDue: bill.refundDue,
      latestPayment: session
        ? latestPaymentBySessionId.get(session.id) || null
        : null,
      orders: tOrders,
    };
  });

  return {
    serverTime: new Date().toISOString(),
    tables: boardTables,
    pendingOrders: serializedOrders.filter(
      (o) => o.status === "PENDING_CONFIRMATION",
    ),
    readyOrders: serializedOrders.filter((o) => o.status === "READY"),
    activeOrders: serializedOrders.filter(
      (o) =>
        o.status === "CONFIRMED" ||
        o.status === "PREPARING" ||
        o.status === "READY",
    ),
    waiterCalls: serializedCalls,
    pendingPayments: serializedPayments.filter((p) => p.status === "REQUESTED"),
  };
}

export async function getKitchenBoardData(
  restaurantId: string,
): Promise<KitchenBoardData> {
  const db = getDb();

  const [tables, queueOrders, servedOrders, categories, items] =
    await Promise.all([
      db
        .select({
          id: restaurantTables.id,
          tableLabel: restaurantTables.tableLabel,
          tableType: restaurantTables.tableType,
        })
        .from(restaurantTables)
        .where(eq(restaurantTables.restaurantId, restaurantId)),
      db
        .select({ order: orders })
        .from(orders)
        .innerJoin(
          tableSessions,
          eq(orders.tableSessionId, tableSessions.id),
        )
        .where(
          and(
            eq(orders.restaurantId, restaurantId),
            ne(tableSessions.status, "CLOSED"),
            inArray(orders.status, ["CONFIRMED", "PREPARING", "READY"]),
          ),
        )
        .orderBy(asc(orders.confirmedAt), asc(orders.createdAt)),
      db
        .select()
        .from(orders)
        .where(
          and(
            eq(orders.restaurantId, restaurantId),
            eq(orders.status, "SERVED"),
          ),
        )
        .orderBy(desc(orders.createdAt))
        .limit(8),
      db
        .select({ id: menuCategories.id, name: menuCategories.name })
        .from(menuCategories)
        .where(eq(menuCategories.restaurantId, restaurantId)),
      db
        .select({
          id: menuItems.id,
          name: menuItems.name,
          categoryId: menuItems.categoryId,
          isAvailable: menuItems.isAvailable,
        })
        .from(menuItems)
        .where(eq(menuItems.restaurantId, restaurantId))
        .orderBy(asc(menuItems.sortOrder), asc(menuItems.name)),
    ]);

  const tableById = new Map(tables.map((t) => [t.id, t]));
  const categoryNameById = new Map(categories.map((c) => [c.id, c.name]));
  const unwrappedQueueOrders = queueOrders.map((row) => row.order);
  const allShownOrders = [...unwrappedQueueOrders, ...servedOrders];
  const itemsByOrder = await fetchOrderItemsMap(allShownOrders.map((o) => o.id));

  const serialize = (o: (typeof allShownOrders)[number]): BoardOrderDTO => {
    const t = tableById.get(o.tableId);
    return {
      id: o.id,
      tableId: o.tableId,
      tableLabel: t?.tableLabel || "Table",
      tableType: t?.tableType || "REGULAR",
      tableSessionId: o.tableSessionId,
      orderNumber: o.orderNumber,
      status: o.status,
      estimatedPrepMins: o.estimatedPrepMins,
      confirmedAt: o.confirmedAt ? o.confirmedAt.toISOString() : null,
      readyAt: o.readyAt ? o.readyAt.toISOString() : null,
      notes: o.notes,
      subtotal: Number(o.subtotal),
      taxAmount: Number(o.taxAmount),
      totalAmount: Number(o.totalAmount),
      createdAt: o.createdAt.toISOString(),
      items: itemsByOrder.get(o.id) || [],
    };
  };

  const serializedQueue = unwrappedQueueOrders.map(serialize);

  return {
    serverTime: new Date().toISOString(),
    confirmedOrders: serializedQueue.filter((o) => o.status === "CONFIRMED"),
    preparingOrders: serializedQueue.filter((o) => o.status === "PREPARING"),
    readyOrders: serializedQueue.filter((o) => o.status === "READY"),
    recentlyServedOrders: servedOrders.map(serialize),
    menuStockItems: items.map((item) => ({
      id: item.id,
      name: item.name,
      categoryName: categoryNameById.get(item.categoryId) || "Menu",
      isAvailable: item.isAvailable,
    })),
  };
}
