import { decryptText } from "./crypto";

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
    activeOrderCount: billableOrders.length,
    isFullyPaid: totalAmount > 0 && remainingDue <= 0.01,
  };
}

export function splitAmountEqually(
  totalAmount: number,
  peopleCount: number,
): number[] {
  const safePeople = Math.max(1, Math.min(20, Math.floor(peopleCount)));
  const safeTotal = Math.max(0, roundMoney(totalAmount));
  const baseShare = Math.floor((safeTotal / safePeople) * 100) / 100;
  const shares = Array.from({ length: safePeople }, () => baseShare);
  const distributed = roundMoney(baseShare * safePeople);
  const remainder = roundMoney(safeTotal - distributed);
  if (remainder > 0 && shares.length > 0) {
    shares[0] = roundMoney(shares[0] + remainder);
  }
  return shares;
}

export function isSessionWifiUnlocked(sessionStatus: string): boolean {
  return (
    sessionStatus === "CONFIRMED_ACTIVE" ||
    sessionStatus === "PAYMENT_REQUESTED"
  );
}

export function resolveGuestWifi(
  sessionStatus: string,
  wifiSsid: string | null | undefined,
  wifiPasswordEnc: string | null | undefined,
): GuestWifiPayload {
  const cleanSsid = wifiSsid?.trim() || null;
  const configured = Boolean(cleanSsid || wifiPasswordEnc);
  const unlocked = isSessionWifiUnlocked(sessionStatus);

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
