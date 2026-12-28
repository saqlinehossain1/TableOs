import { decryptText } from "./crypto";

export { splitAmountEqually } from "./bill-split";

export type BillOrderInput = {
  status: string;
  subtotal: string | number;
  taxAmount: string | number;
  totalAmount: string | number;
};

export type BillPaymentInput = {
  status: string;
  amount: string | number;
};

export type SessionBillSummary = {
  subtotal: number;
  taxAmount: number;
  totalAmount: number;
  paidAmount: number;
  pendingRequestedAmount: number;
  remainingDue: number;
  availableToRequest: number;
  /** Paid for food that was cancelled later, so the guest gets it back. */
  refundDue: number;
  activeOrderCount: number;
  isFullyPaid: boolean;
};

export type GuestWifiPayload = {
  configured: boolean;
  unlocked: boolean;
  ssid: string | null;
  password: string | null;
};

function roundMoney(value: number): number {
  return Math.round(value * 100) / 100;
}

export function calculateSessionBill(
  sessionOrders: BillOrderInput[],
  sessionPayments: BillPaymentInput[] = [],
): SessionBillSummary {
  const billableOrders = sessionOrders.filter((o) => o.status !== "CANCELLED");

  const subtotal = roundMoney(
    billableOrders.reduce((sum, o) => sum + Number(o.subtotal || 0), 0),
  );
  const taxAmount = roundMoney(
    billableOrders.reduce((sum, o) => sum + Number(o.taxAmount || 0), 0),
  );
  const totalAmount = roundMoney(
    billableOrders.reduce((sum, o) => sum + Number(o.totalAmount || 0), 0),
  );

  const paidAmount = roundMoney(
    sessionPayments
      .filter((p) => p.status === "PAID")
      .reduce((sum, p) => sum + Number(p.amount || 0), 0),
  );

  const pendingRequestedAmount = roundMoney(
    sessionPayments
      .filter((p) => p.status === "REQUESTED")
      .reduce((sum, p) => sum + Number(p.amount || 0), 0),
  );

  const remainingDue = roundMoney(Math.max(0, totalAmount - paidAmount));
  const availableToRequest = roundMoney(
    Math.max(0, remainingDue - pendingRequestedAmount),
  );

  return {
    subtotal,
    taxAmount,
    totalAmount,
    paidAmount,
    pendingRequestedAmount,
    remainingDue,
    availableToRequest,
    refundDue: roundMoney(Math.max(0, paidAmount - totalAmount)),
    activeOrderCount: billableOrders.length,
    isFullyPaid: totalAmount > 0 && remainingDue <= 0.01,
  };
}

type WifiSession = { status: string; confirmedByStaffId: string | null };

/** The status alone is not enough: asking for the bill changes it too. */
export function isSessionWifiUnlocked(session: WifiSession): boolean {
  return session.status !== "CLOSED" && session.confirmedByStaffId !== null;
}

export function resolveGuestWifi(
  session: WifiSession,
  wifiSsid: string | null | undefined,
  wifiPasswordEnc: string | null | undefined,
): GuestWifiPayload {
  const cleanSsid = wifiSsid?.trim() || null;
  const configured = Boolean(cleanSsid || wifiPasswordEnc);
  const unlocked = isSessionWifiUnlocked(session);

  if (!configured || !unlocked) {
    return {
      configured,
      unlocked: false,
      ssid: cleanSsid,
      password: null,
    };
  }

  let decryptedPassword: string | null = null;
  if (wifiPasswordEnc) {
    try {
      decryptedPassword = decryptText(wifiPasswordEnc);
    } catch {
      decryptedPassword = null;
    }
  }

  return {
    configured,
    unlocked: true,
    ssid: cleanSsid,
    password: decryptedPassword,
  };
}
