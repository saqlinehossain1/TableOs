"use client";

import {
  AlertTriangle,
  ArrowLeft,
  BellRing,
  CheckCircle2,
  Clock,
  Crown,
  Droplets,
  Gamepad2,
  Globe,
  HelpCircle,
  Lock,
  Minus,
  Plus,
  Receipt,
  RefreshCw,
  Search,
  ShoppingBag,
  Sparkles,
  Star,
  Trash2,
  Utensils,
  UtensilsCrossed,
  Wifi,
  X,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  type BillLineReference,
  GuestBillSplitPanel,
  type GuestPaymentDTO,
  GuestReviewCard,
} from "@/components/guest-bill-review-modal";
import {
  GuestGamesPanel,
  GuestWifiPanel,
} from "@/components/guest-lounge-modal";
import { BlurFade } from "@/components/motion-primitives";
import { ThemeToggle } from "@/components/theme-toggle";
import { MagicCard } from "@/components/ui/magic-ui";
import { ButtonSpinner } from "@/components/ui/loaders";
import type {
  GuestWifiPayload,
  SessionBillSummary,
} from "@/lib/guest-experience";
import { calculateOrderTotals } from "@/lib/order-pricing";
import { getOrderProgressStep } from "@/lib/order-workflow";

export type GuestCategory = {
  id: string;
  name: string;
};

export type GuestVariant = {
  id: string;
  name: string;
  priceDelta: number;
  isAvailable: boolean;
};

export type GuestMenuItem = {
  id: string;
  categoryId: string;
  name: string;
  description: string;
  ingredients: string;
  allergens: string;
  tags: string;
  price: number;
  imageUrl: string | null;
  isAvailable: boolean;
  defaultPrepMins: number;
  variants: GuestVariant[];
};

export type GuestOrderItem = {
  id: string;
  nameSnapshot: string;
  variantNameSnapshot: string | null;
  unitPriceSnapshot: string;
  quantity: number;
  specialInstructions: string;
};

export type GuestOrder = {
  id: string;
  orderNumber: number;
  status: string;
  estimatedPrepMins: number | null;
  notes: string;
  subtotal: string;
  taxAmount: string;
  totalAmount: string;
  createdAt: string;
  items: GuestOrderItem[];
};

type CartEntry = {
  key: string;
  menuItemId: string;
  name: string;
  variantId: string | null;
  variantName: string | null;
  unitPrice: number;
  quantity: number;
  specialInstructions: string;
};

export type CustomerHubSection =
  | "hub"
  | "menu"
  | "waiter"
  | "wifi"
  | "games"
  | "bill"
  | "review";

const COPY = {
  en: {
    backToHub: "Table Hub",
    hubSubtitle: "Tap a service card below to start your dining experience.",
    menuTileTitle: "Browse Menu & Order",
    menuTileDesc: "Explore dishes, customize portions & submit to your table.",
    waiterTileTitle: "Call Waiter",
    waiterTileDesc: "Water, cutlery, bill or table assistance.",
    wifiTileTitle: "Guest Wi-Fi",
    gamesTileTitle: "Mini Games",
    billTileTitle: "Bill & Split",
    reviewTileTitle: "Rate & Review",
    unlockOrderConfirm: "Unlocks on order confirm",
    unlockOrderPlaced: "Order first to unlock",
    needWaiter: "Need immediate help from your server?",
    staffOnline: "Staff Online",
    callWaiterBtn: "Call Waiter",
    waterChip: "Water / Tissue",
    helpChip: "Need Help",
    billChip: "Bring Bill",
    waiterNotified: "Waiter notified! Someone will be at your table shortly.",
    waiterCooldown: "Waiter called · Wait",
    reservedBanner:
      "This table is marked Reserved. Please confirm with a waiter before placing an order.",
    searchPlaceholder: "Search dishes or ingredients...",
    allCategories: "All",
    outOfStock: "Out of Stock",
    unavailableBtn: "Unavailable",
    ingredients: "Ingredients",
    allergens: "Allergens",
    choosePortion: "Choose Portion",
    specialNote: "Special Instructions (Optional)",
    specialNotePlaceholder: "e.g. Less spicy, extra raita on the side...",
    addToCart: "Add to Cart",
    viewCart: "View Cart",
    yourCart: "Your Order Cart",
    orderNotes: "Note for Waiter / Kitchen (Optional)",
    subtotal: "Subtotal",
    vat: "VAT",
    total: "Total",
    placeOrder: "Submit Order (Staff Will Confirm)",
    placingOrder: "Submitting...",
    staffNote:
      "Orders are verified at your table by a staff member before going to the kitchen.",
    myOrders: "My Orders",
    noOrders: "No orders submitted yet.",
    sessionClosedTitle: "Dining Session Completed",
    sessionClosedDesc:
      "Your table session has been closed by staff. Scan the table QR code again to start a fresh session.",
    statusLabels: {
      PENDING_CONFIRMATION: "Waiting for Staff Confirmation",
      CONFIRMED: "Confirmed · Sent to Kitchen",
      PREPARING: "Preparing in Kitchen",
      READY: "Ready to Serve",
      SERVED: "Served",
      CANCELLED: "Cancelled",
    } as Record<string, string>,
  },
  bn: {
    backToHub: "টেবিল হাব",
    hubSubtitle: "আপনার প্রয়োজনীয় সার্ভিস কার্ডে ট্যাপ করুন।",
    menuTileTitle: "মেনু দেখুন ও অর্ডার করুন",
    menuTileDesc: "খাবারের বিস্তারিত, উপাদান দেখে কার্টে অর্ডার করুন।",
    waiterTileTitle: "ওয়েটার ডাকুন",
    waiterTileDesc: "পানি, টিস্যু, সাহায্য বা বিলের জন্য কল করুন।",
    wifiTileTitle: "গেস্ট ওয়াই-ফাই",
    gamesTileTitle: "মিনি গেমস",
    billTileTitle: "বিল ও বিল স্প্লিট",
    reviewTileTitle: "রিভিউ দিন",
    unlockOrderConfirm: "অর্ডার কনফার্মে খুলবে",
    unlockOrderPlaced: "প্রথমে অর্ডার করুন",
    needWaiter: "সরাসরি ওয়েটারকে টেবিলে ডাকুন",
    staffOnline: "স্টাফ অনলাইনে",
    callWaiterBtn: "ওয়েটারকে কল করুন",
    waterChip: "পানি / টিস্যু",
    helpChip: "সাহায্য চাই",
    billChip: "বিল দিন",
    waiterNotified: "ওয়েটারকে জানানো হয়েছে! কিছুক্ষণের মধ্যেই আসবেন।",
    waiterCooldown: "কল পাঠানো হয়েছে · অপেক্ষা করুন",
    reservedBanner:
      "এই টেবিলটি রিজার্ভড করা আছে। অর্ডার করার আগে অনুগ্রহ করে ওয়েটারের সাথে নিশ্চিত হয়ে নিন।",
    searchPlaceholder: "খাবারের নাম বা উপাদান খুঁজুন...",
    allCategories: "সবগুলো",
    outOfStock: "শেষ হয়ে গেছে",
    unavailableBtn: "পাওয়া যাচ্ছে না",
    ingredients: "কী দিয়ে তৈরি (উপাদান)",
    allergens: "অ্যালার্জি সতর্কতা",
    choosePortion: "পোরশন বেছে নিন",
    specialNote: "বিশেষ নির্দেশনা (ঐচ্ছিক)",
    specialNotePlaceholder: "যেমন: ঝাল কম দেবেন...",
    addToCart: "কার্টে যোগ করুন",
    viewCart: "কার্ট দেখুন",
    yourCart: "আপনার অর্ডার কার্ট",
    orderNotes: "ওয়েটার বা কিচেনের জন্য নোট (ঐচ্ছিক)",
    subtotal: "সাবটোটাল",
    vat: "ভ্যাট",
    total: "সর্বমোট",
    placeOrder: "অর্ডার পাঠান (স্টাফ কনফার্ম করবেন)",
    placingOrder: "পাঠানো হচ্ছে...",
    staffNote:
      "অর্ডার পাঠানোর পর স্টাফ টেবিল যাচাই করে কনফার্ম করলে খাবার কিচেনে যাবে।",
    myOrders: "আমার অর্ডার",
    noOrders: "এখনো কোনো অর্ডার পাঠানো হয়নি।",
    sessionClosedTitle: "আপনার টেবিল সেশন শেষ হয়েছে",
    sessionClosedDesc:
      "স্টাফ এই টেবিলের সেশনটি ক্লোজ করেছেন। নতুন করে মেনু দেখতে টেবিলের QR কোড আবার স্ক্যান করুন।",
    statusLabels: {
      PENDING_CONFIRMATION: "স্টাফ কনফার্মেশনের অপেক্ষায়",
      CONFIRMED: "কনফার্মড · কিচেনে পাঠানো হয়েছে",
      PREPARING: "রান্না চলছে",
      READY: "সার্ভ করার জন্য প্রস্তুত",
      SERVED: "সার্ভ করা হয়েছে",
      CANCELLED: "বাতিল করা হয়েছে",
    } as Record<string, string>,
  },
};

export function CustomerMenu({
  restaurant,
  table,
  session,
  categories,
  items,
  initialOrders,
  initialWifi,
  initialBill,
  initialPayments = [],
  initialReviewSubmitted = false,
}: {
  restaurant: {
    name: string;
    slug: string;
    accentColor: string;
    logoUrl?: string | null;
    vatPercent: number;
    googleReviewUrl?: string | null;
  };
  table: {
    tableLabel: string;
    capacity: number;
    qrToken: string;
    tableType: "REGULAR" | "VIP";
    isReserved: boolean;
  };
  session: {
    id: string;
    sessionToken: string;
    status: string;
  };
  categories: GuestCategory[];
  items: GuestMenuItem[];
  initialOrders: GuestOrder[];
  initialWifi?: GuestWifiPayload;
  initialBill?: SessionBillSummary;
  initialPayments?: GuestPaymentDTO[];
  initialReviewSubmitted?: boolean;
}) {
  const [lang, setLang] = useState<"en" | "bn">("en");
  const t = COPY[lang];

  const [activeSection, setActiveSection] = useState<CustomerHubSection>("hub");
  const [lockToast, setLockToast] = useState<string | null>(null);

  const [selectedCategory, setSelectedCategory] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [menuItemsState, setMenuItemsState] = useState<GuestMenuItem[]>(items);
  const [ordersList, setOrdersList] = useState<GuestOrder[]>(initialOrders);
  const [, setSessionStatus] = useState(session.status);
  const [sessionClosed, setSessionClosed] = useState(false);

  const [wifiState, setWifiState] = useState<GuestWifiPayload>(
    initialWifi || {
      configured: false,
      unlocked: false,
      ssid: null,
      password: null,
    },
  );
  const [billState, setBillState] = useState<SessionBillSummary>(
    initialBill || {
      subtotal: 0,
      taxAmount: 0,
      totalAmount: 0,
      paidAmount: 0,
      pendingRequestedAmount: 0,
      remainingDue: 0,
      availableToRequest: 0,
      activeOrderCount: 0,
      isFullyPaid: false,
    },
  );
  const [paymentsList, setPaymentsList] =
    useState<GuestPaymentDTO[]>(initialPayments);
  const [reviewSubmitted, setReviewSubmitted] = useState(
    initialReviewSubmitted,
  );

  // Waiter Call state
  const [cooldownLeft, setCooldownLeft] = useState(0);
  const [callingWaiter, setCallingWaiter] = useState(false);
  const [waiterBanner, setWaiterBanner] = useState<string | null>(null);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  // Dish detail modal
  const [activeDish, setActiveDish] = useState<GuestMenuItem | null>(null);
  const [selectedVariantId, setSelectedVariantId] = useState<string | null>(
    null,
  );
  const [dishQty, setDishQty] = useState(1);
  const [dishNotes, setDishNotes] = useState("");

  // Cart state
  const cartStorageKey = `tableos_cart_${session.sessionToken}`;
  const [cart, setCart] = useState<CartEntry[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [ordersSheetOpen, setOrdersSheetOpen] = useState(false);
  const [orderNotes, setOrderNotes] = useState("");
  const [submittingOrder, setSubmittingOrder] = useState(false);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(cartStorageKey);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          setCart(parsed);
        }
      }
    } catch {
      // Ignore storage errors on restricted mobile browsers.
    }
  }, [cartStorageKey]);

  useEffect(() => {
    try {
      window.localStorage.setItem(cartStorageKey, JSON.stringify(cart));
    } catch {
      // Ignore storage errors.
    }
  }, [cart, cartStorageKey]);

  useEffect(() => {
    if (cooldownLeft <= 0) return;
    const timer = setInterval(() => {
      setCooldownLeft((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldownLeft]);

  const refreshSession = useCallback(async () => {
    try {
      const params = new URLSearchParams({
        slug: restaurant.slug,
        qrToken: table.qrToken,
        sessionToken: session.sessionToken,
      });
      const res = await fetch(`/api/guest/session?${params.toString()}`);
      const data = await res.json();
      if (res.status === 409 && data.sessionClosed) {
        setSessionClosed(true);
        return;
      }
      if (res.ok) {
        setSessionStatus(data.session.status);
        setOrdersList(data.orders || []);
        if (data.wifi) setWifiState(data.wifi);
        if (data.bill) setBillState(data.bill);
        if (Array.isArray(data.payments)) setPaymentsList(data.payments);
        if (typeof data.reviewSubmitted === "boolean") {
          setReviewSubmitted(data.reviewSubmitted);
        }
        if (data.itemAvailability && typeof data.itemAvailability === "object") {
          const map = data.itemAvailability as Record<string, boolean>;
          setMenuItemsState((prev) =>
            prev.map((item) =>
              item.id in map
                ? { ...item, isAvailable: map[item.id] }
                : item,
            ),
          );
        }
      }
    } catch {
      // Silent background refresh failure.
    }
  }, [restaurant.slug, table.qrToken, session.sessionToken]);

  const hasLiveOrders = useMemo(
    () =>
      ordersList.some(
        (o) => o.status !== "SERVED" && o.status !== "CANCELLED",
      ),
    [ordersList],
  );

  const hasPlacedOrder =
    billState.activeOrderCount > 0 ||
    ordersList.some((o) => o.status !== "CANCELLED");

  const billOrderLines: BillLineReference[] = useMemo(() => {
    const out: BillLineReference[] = [];
    for (const order of ordersList) {
      if (order.status === "CANCELLED") continue;
      for (const line of order.items) {
        out.push({
          id: line.id,
          orderNumber: order.orderNumber,
          nameSnapshot: line.nameSnapshot,
          variantNameSnapshot: line.variantNameSnapshot,
          unitPriceSnapshot: line.unitPriceSnapshot,
          quantity: line.quantity,
        });
      }
    }
    return out;
  }, [ordersList]);

  useEffect(() => {
    if (sessionClosed) return;
    const interval = setInterval(refreshSession, hasLiveOrders ? 5_000 : 12_000);
    return () => clearInterval(interval);
  }, [refreshSession, sessionClosed, hasLiveOrders]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return menuItemsState.filter((item) => {
      if (selectedCategory !== "ALL" && item.categoryId !== selectedCategory) {
        return false;
      }
      if (
        q &&
        !item.name.toLowerCase().includes(q) &&
        !item.ingredients.toLowerCase().includes(q) &&
        !item.tags.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [menuItemsState, selectedCategory, searchQuery]);

  const cartTotals = useMemo(() => {
    return calculateOrderTotals(
      cart.map((c) => ({ unitPrice: c.unitPrice, quantity: c.quantity })),
      restaurant.vatPercent,
    );
  }, [cart, restaurant.vatPercent]);

  const totalCartItems = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity, 0),
    [cart],
  );

  function navigateSection(target: CustomerHubSection) {
    setLockToast(null);
    if ((target === "wifi" || target === "games") && !wifiState.unlocked) {
      setLockToast(
        lang === "bn"
          ? "এই অপশনটি অর্ডার দেওয়ার পর ওয়েটার কনফার্ম করলে আনলক হবে।"
          : "Place an order and wait for server confirmation to unlock Wi-Fi & Games.",
      );
      return;
    }
    if ((target === "bill" || target === "review") && !hasPlacedOrder) {
      setLockToast(
        lang === "bn"
          ? "বিল স্প্লিট বা রিভিউ ব্যবহার করতে প্রথমে অন্তত একটি অর্ডার দিন।"
          : "Place at least one order first before splitting the bill or leaving a review.",
      );
      return;
    }
    setActiveSection(target);
  }

  function openDishModal(item: GuestMenuItem) {
    if (!item.isAvailable) return;
    setActiveDish(item);
    const firstAvailVariant = item.variants.find((v) => v.isAvailable) || null;
    setSelectedVariantId(firstAvailVariant?.id || null);
    setDishQty(1);
    setDishNotes("");
  }

  function addDishToCart() {
    if (!activeDish) return;
    const variant =
      activeDish.variants.find((v) => v.id === selectedVariantId) || null;
    const unitPrice = activeDish.price + (variant ? variant.priceDelta : 0);
    const key = `${activeDish.id}:${variant?.id || "base"}:${dishNotes.trim()}`;

    setCart((prev) => {
      const existing = prev.find((c) => c.key === key);
      if (existing) {
        return prev.map((c) =>
          c.key === key ? { ...c, quantity: c.quantity + dishQty } : c,
        );
      }
      return [
        ...prev,
        {
          key,
          menuItemId: activeDish.id,
          name: activeDish.name,
          variantId: variant?.id || null,
          variantName: variant?.name || null,
          unitPrice,
          quantity: dishQty,
          specialInstructions: dishNotes.trim(),
        },
      ];
    });
    setActiveDish(null);
  }

  function updateCartQty(key: string, delta: number) {
    setCart((prev) =>
      prev
        .map((c) => (c.key === key ? { ...c, quantity: c.quantity + delta } : c))
        .filter((c) => c.quantity > 0),
    );
  }

  async function handleCallWaiter(
    callType: "GENERAL" | "WATER" | "BILL" | "HELP",
  ) {
    if (cooldownLeft > 0 || callingWaiter) return;
    setCallingWaiter(true);
    setErrorBanner(null);
    setWaiterBanner(null);

    try {
      const res = await fetch("/api/guest/waiter-call", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slug: restaurant.slug,
          qrToken: table.qrToken,
          sessionToken: session.sessionToken,
          callType,
        }),
      });
      const data = await res.json();
      if (res.status === 409 && data.sessionClosed) {
        setSessionClosed(true);
        return;
      }
      if (!res.ok) {
        if (data.retryAfterSeconds) {
          setCooldownLeft(data.retryAfterSeconds);
        }
        setErrorBanner(data.error || "Could not call waiter.");
        return;
      }

      setCooldownLeft(data.cooldownSeconds || 45);
      setWaiterBanner(t.waiterNotified);
    } catch {
      setErrorBanner("Network error while contacting waiter.");
    } finally {
      setCallingWaiter(false);
    }
  }

  async function handleSubmitOrder() {
    if (cart.length === 0 || submittingOrder) return;
    setSubmittingOrder(true);
    setErrorBanner(null);

    try {
      const res = await fetch("/api/guest/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slug: restaurant.slug,
          qrToken: table.qrToken,
          sessionToken: session.sessionToken,
          notes: orderNotes.trim(),
          items: cart.map((c) => ({
            menuItemId: c.menuItemId,
            variantId: c.variantId,
            quantity: c.quantity,
            specialInstructions: c.specialInstructions,
          })),
        }),
      });
      const data = await res.json();
      if (res.status === 409 && data.sessionClosed) {
        setSessionClosed(true);
        return;
      }
      if (!res.ok) {
        setErrorBanner(data.error || "Could not submit order.");
        return;
      }

      setOrdersList((prev) => [data.order, ...prev]);
      setCart([]);
      setOrderNotes("");
      setCartOpen(false);
      setOrdersSheetOpen(true);
      void refreshSession();
    } catch {
      setErrorBanner("Network error while submitting order.");
    } finally {
      setSubmittingOrder(false);
    }
  }

  if (sessionClosed) {
    return (
      <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-5 py-10 text-center">
        <div className="space-y-4 rounded-3xl border border-zinc-200 bg-white p-7 shadow-xs">
          <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600" />
          <div>
            <h1 className="font-display text-xl font-bold text-zinc-900">
              {t.sessionClosedTitle}
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-zinc-600">
              {t.sessionClosedDesc}
            </p>
          </div>

          {billState.totalAmount > 0 && (
            <div className="rounded-2xl border border-zinc-200 bg-[#FAF8F5] px-4 py-3 font-mono text-xs">
              <div className="flex justify-between font-bold text-zinc-900">
                <span>Total Table Bill</span>
                <span>৳{billState.totalAmount.toFixed(0)}</span>
              </div>
            </div>
          )}

          <GuestReviewCard
            lang={lang}
            slug={restaurant.slug}
            qrToken={table.qrToken}
            sessionToken={session.sessionToken}
            reviewSubmitted={reviewSubmitted}
            googleReviewUrl={restaurant.googleReviewUrl || null}
            onSubmitted={() => setReviewSubmitted(true)}
          />

          <button
            type="button"
            onClick={() => window.location.reload()}
            className="btn-tactile-primary inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold"
          >
            <RefreshCw className="h-4 w-4" />
            Reload
          </button>
        </div>
      </main>
    );
  }

  const activeDishVariant = activeDish?.variants.find(
    (v) => v.id === selectedVariantId,
  );
  const activeDishUnitPrice =
    (activeDish?.price || 0) + (activeDishVariant?.priceDelta || 0);

  const sectionTabs: {
    id: CustomerHubSection;
    label: string;
    locked: boolean;
  }[] = [
    { id: "hub", label: t.backToHub, locked: false },
    { id: "menu", label: lang === "bn" ? "মেনু" : "Menu", locked: false },
    { id: "waiter", label: lang === "bn" ? "ওয়েটার" : "Waiter", locked: false },
    { id: "wifi", label: "Wi-Fi", locked: !wifiState.unlocked },
    { id: "games", label: lang === "bn" ? "গেমস" : "Games", locked: !wifiState.unlocked },
    { id: "bill", label: lang === "bn" ? "বিল স্প্লিট" : "Split Bill", locked: !hasPlacedOrder },
    { id: "review", label: lang === "bn" ? "রিভিউ" : "Review", locked: !hasPlacedOrder },
  ];

  return (
    <div
      className="mx-auto min-h-screen max-w-md bg-transparent pb-28"
      style={
        {
          "--restaurant-accent": restaurant.accentColor,
          "--accent-primary": restaurant.accentColor,
        } as React.CSSProperties
      }
    >
      {/* 1. Compact Header */}
      <header className="sticky top-0 z-30 flex flex-col gap-2.5 border-b border-[#E1DED4] bg-[#F6F5F1]/90 px-4 py-3.5 backdrop-blur-sm print:hidden">
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2.5">
            {restaurant.logoUrl ? (
              <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#E1DED4] bg-[#FBFAF7] p-0.5 shadow-xs">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={restaurant.logoUrl}
                  alt={`${restaurant.name} logo`}
                  className="h-full w-full object-contain"
                />
              </div>
            ) : (
              <div
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-white shadow-xs"
                style={{ backgroundColor: restaurant.accentColor }}
              >
                <Utensils className="h-4 w-4" />
              </div>
            )}
            <div className="min-w-0">
              <h1 className="font-display truncate text-xl font-semibold text-[#1C211E]">
                {restaurant.name}
              </h1>
              <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold ${
                    table.tableType === "VIP"
                      ? "bg-amber-100 text-amber-800"
                      : "bg-zinc-100 text-zinc-800"
                  }`}
                >
                  {table.tableType === "VIP" && <Crown className="h-3 w-3" />}
                  {table.tableLabel}
                </span>

                {ordersList.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setOrdersSheetOpen(true)}
                    className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-bold tabular-nums text-emerald-700"
                  >
                    <Sparkles className="h-3 w-3" />
                    {t.myOrders} ({ordersList.length})
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <ThemeToggle className="h-8 w-8 rounded-full" />
            <button
              type="button"
              onClick={() => setLang((prev) => (prev === "en" ? "bn" : "en"))}
              className="inline-flex shrink-0 items-center gap-1 rounded-full border border-zinc-200 bg-[#FAF8F5] px-3 py-1 text-xs font-semibold text-zinc-900 transition hover:bg-[#F4F1EC]"
            >
              <Globe className="h-3.5 w-3.5 text-zinc-500" />
              {lang === "en" ? "EN / বাংলা" : "বাংলা / EN"}
            </button>
          </div>
        </div>

        {table.isReserved && (
          <div className="flex items-center gap-2 rounded-xl border border-indigo-300 bg-indigo-50 px-3 py-2 text-xs font-semibold text-indigo-700">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>{t.reservedBanner}</span>
          </div>
        )}

        {/* Section Quick Switcher when outside Hub */}
        {activeSection !== "hub" && (
          <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pt-1">
            {sectionTabs.map((tab) => {
              const active = activeSection === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => navigateSection(tab.id)}
                  className={`inline-flex shrink-0 items-center gap-1 rounded-full px-3 py-1.5 text-[11px] font-bold transition ${
                    active
                      ? "bg-zinc-900 text-white"
                      : tab.locked
                        ? "border border-zinc-200 bg-zinc-100 text-zinc-400"
                        : "border border-zinc-200 bg-[#FAF8F5] text-zinc-700 hover:border-orange-300"
                  }`}
                >
                  {tab.id === "hub" && <ArrowLeft className="h-3 w-3" />}
                  {tab.locked && <Lock className="h-3 w-3 text-amber-500" />}
                  {tab.label}
                </button>
              );
            })}
          </div>
        )}
      </header>

      {/* Dependency Lock Toast */}
      {lockToast && (
        <div className="mx-4 mt-3 flex items-center justify-between gap-2 rounded-2xl border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-xs font-semibold text-amber-900 animate-blur-slide">
          <span className="flex items-center gap-2">
            <Lock className="h-4 w-4 shrink-0 text-amber-600" />
            {lockToast}
          </span>
          <button
            type="button"
            onClick={() => setLockToast(null)}
            className="rounded-lg p-1 text-amber-700"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Live Order Banner across Hub/Views */}
      {hasLiveOrders && (
        <section aria-label="Live order status" className="px-4 pt-3 print:hidden">
          {ordersList
            .filter((o) => o.status !== "SERVED" && o.status !== "CANCELLED")
            .slice(0, 1)
            .map((latestOrder) => {
              const step = getOrderProgressStep(latestOrder.status);
              return (
                <button
                  key={latestOrder.id}
                  type="button"
                  onClick={() => setOrdersSheetOpen(true)}
                  className="surface-card flex w-full items-center justify-between gap-3 rounded-2xl border border-orange-200 bg-white px-4 py-3 text-left transition hover:border-orange-300"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                      <span className="text-xs font-semibold tabular-nums text-zinc-900">
                        Order #{latestOrder.orderNumber}
                      </span>
                      <span className="truncate text-xs font-semibold text-[#C2410C]">
                        {t.statusLabels[latestOrder.status] || latestOrder.status}
                      </span>
                    </div>
                    <div className="mt-2 grid grid-cols-4 gap-1">
                      {[0, 1, 2, 3].map((idx) => (
                        <div
                          key={idx}
                          className={`h-1 rounded-full ${
                            step >= idx
                              ? latestOrder.status === "READY"
                                ? "bg-emerald-500"
                                : "bg-[#EA580C]"
                              : "bg-zinc-200"
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                  <span className="shrink-0 rounded-xl bg-[#FAF8F5] px-2.5 py-1 text-[11px] font-bold text-zinc-700">
                    {latestOrder.estimatedPrepMins
                      ? `~${latestOrder.estimatedPrepMins}m`
                      : "Live"}
                  </span>
                </button>
              );
            })}
        </section>
      )}

      {/* ==================== SECTION: TABLE HOME HUB ==================== */}
      {activeSection === "hub" && (
        <main className="space-y-4 px-4 pt-4">
          <BlurFade>
            <p className="text-xs font-medium text-zinc-500">
              {t.hubSubtitle}
            </p>
          </BlurFade>

          {/* 6-Tile Interactive Bento Hub */}
          <div className="grid grid-cols-2 gap-3">
            {/* 1. Menu & Order (Hero Full-Width Card) */}
            <MagicCard
              onClick={() => navigateSection("menu")}
              className="col-span-2 rounded-3xl border-orange-200/80 bg-gradient-to-br from-white via-[#FFFBF7] to-[#FFF2E8] p-5"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1.5">
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#FFF7ED] px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#C2410C]">
                    <UtensilsCrossed className="h-3 w-3" />
                    {menuItemsState.filter((m) => m.isAvailable).length} Dishes Available
                  </span>
                  <h2 className="font-display text-lg font-extrabold text-zinc-900">
                    {t.menuTileTitle}
                  </h2>
                  <p className="text-xs leading-relaxed text-zinc-600">
                    {t.menuTileDesc}
                  </p>
                </div>
                <div
                  className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-white shadow-md"
                  style={{ backgroundColor: restaurant.accentColor }}
                >
                  <UtensilsCrossed className="h-6 w-6" />
                </div>
              </div>
              <div className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-zinc-900 px-3.5 py-2 text-xs font-bold text-white">
                {lang === "bn" ? "মেনু ওপেন করুন →" : "Open Digital Menu →"}
              </div>
            </MagicCard>

            {/* 2. Call Waiter (Always Unlocked) */}
            <MagicCard
              onClick={() => navigateSection("waiter")}
              className="rounded-3xl p-4"
            >
              <div className="flex items-center justify-between">
                <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-rose-50 text-rose-600">
                  <BellRing className="h-5 w-5" />
                </div>
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
              </div>
              <h3 className="mt-3 font-display text-sm font-extrabold text-zinc-900">
                {t.waiterTileTitle}
              </h3>
              <p className="mt-0.5 text-[11px] leading-snug text-zinc-500">
                {t.waiterTileDesc}
              </p>
            </MagicCard>

            {/* 3. Bill & Split Bill (Locked until 1st order placed) */}
            <MagicCard
              onClick={() => navigateSection("bill")}
              className={`rounded-3xl p-4 ${
                !hasPlacedOrder ? "bg-zinc-50/90 opacity-85" : "border-emerald-200"
              }`}
            >
              <div className="flex items-center justify-between">
                <div
                  className={`flex h-10 w-10 items-center justify-center rounded-2xl ${
                    hasPlacedOrder
                      ? "bg-emerald-50 text-emerald-700"
                      : "bg-zinc-100 text-zinc-400"
                  }`}
                >
                  <Receipt className="h-5 w-5" />
                </div>
                {!hasPlacedOrder ? (
                  <Lock className="h-4 w-4 text-amber-500" />
                ) : (
                  <span className="font-mono text-xs font-extrabold text-emerald-700">
                    {billState.isFullyPaid
                      ? "Paid"
                      : `৳${billState.remainingDue.toFixed(0)}`}
                  </span>
                )}
              </div>
              <h3 className="mt-3 font-display text-sm font-extrabold text-zinc-900">
                {t.billTileTitle}
              </h3>
              <p className="mt-0.5 text-[11px] leading-snug text-zinc-500">
                {hasPlacedOrder
                  ? lang === "bn"
                    ? "বন্ধুদের সাথে সমান বা আইটেম অনুযায়ী ভাগ করুন"
                    : "Split equal or by item & pay"
                  : t.unlockOrderPlaced}
              </p>
            </MagicCard>

            {/* 4. Guest Wi-Fi (Locked until waiter confirms an order) */}
            <MagicCard
              onClick={() => navigateSection("wifi")}
              className={`rounded-3xl p-4 ${
                !wifiState.unlocked ? "bg-zinc-50/90 opacity-85" : "border-sky-200"
              }`}
            >
              <div className="flex items-center justify-between">
                <div
                  className={`flex h-10 w-10 items-center justify-center rounded-2xl ${
                    wifiState.unlocked
                      ? "bg-sky-50 text-sky-600"
                      : "bg-zinc-100 text-zinc-400"
                  }`}
                >
                  <Wifi className="h-5 w-5" />
                </div>
                {wifiState.unlocked ? (
                  <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                    Open
                  </span>
                ) : (
                  <Lock className="h-4 w-4 text-amber-500" />
                )}
              </div>
              <h3 className="mt-3 font-display text-sm font-extrabold text-zinc-900">
                {t.wifiTileTitle}
              </h3>
              <p className="mt-0.5 text-[11px] leading-snug text-zinc-500">
                {wifiState.unlocked
                  ? lang === "bn"
                    ? "১-ট্যাপে পাসওয়ার্ড কপি করুন"
                    : "Tap to view & copy password"
                  : t.unlockOrderConfirm}
              </p>
            </MagicCard>

            {/* 5. Mini Games (Locked until waiter confirms an order) */}
            <MagicCard
              onClick={() => navigateSection("games")}
              className={`rounded-3xl p-4 ${
                !wifiState.unlocked ? "bg-zinc-50/90 opacity-85" : "border-indigo-200"
              }`}
            >
              <div className="flex items-center justify-between">
                <div
                  className={`flex h-10 w-10 items-center justify-center rounded-2xl ${
                    wifiState.unlocked
                      ? "bg-indigo-50 text-indigo-600"
                      : "bg-zinc-100 text-zinc-400"
                  }`}
                >
                  <Gamepad2 className="h-5 w-5" />
                </div>
                {!wifiState.unlocked && <Lock className="h-4 w-4 text-amber-500" />}
              </div>
              <h3 className="mt-3 font-display text-sm font-extrabold text-zinc-900">
                {t.gamesTileTitle}
              </h3>
              <p className="mt-0.5 text-[11px] leading-snug text-zinc-500">
                {wifiState.unlocked
                  ? "Tic-Tac-Toe & 10s Tap Rush"
                  : t.unlockOrderConfirm}
              </p>
            </MagicCard>

            {/* 6. Review & Rating (Full Width Card, Locked until order placed) */}
            <MagicCard
              onClick={() => navigateSection("review")}
              className={`col-span-2 rounded-3xl p-4 ${
                !hasPlacedOrder ? "bg-zinc-50/90 opacity-85" : ""
              }`}
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl ${
                      hasPlacedOrder
                        ? "bg-amber-50 text-amber-600"
                        : "bg-zinc-100 text-zinc-400"
                    }`}
                  >
                    <Star className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="font-display text-sm font-extrabold text-zinc-900">
                      {t.reviewTileTitle}
                    </h3>
                    <p className="text-[11px] text-zinc-500">
                      {reviewSubmitted
                        ? lang === "bn"
                          ? "রিভিউ দেওয়া হয়েছে — ধন্যবাদ!"
                          : "Feedback submitted — thank you!"
                        : hasPlacedOrder
                          ? lang === "bn"
                            ? "খাবার ও সার্ভিস রেট করুন"
                            : "Rate food & service (Write-only privacy)"
                          : t.unlockOrderPlaced}
                    </p>
                  </div>
                </div>
                {!hasPlacedOrder ? (
                  <Lock className="h-4 w-4 shrink-0 text-amber-500" />
                ) : (
                  <span className="rounded-xl bg-[#FAF8F5] px-2.5 py-1 text-[11px] font-bold text-zinc-700">
                    {reviewSubmitted ? "Done ✓" : "Rate →"}
                  </span>
                )}
              </div>
            </MagicCard>
          </div>
        </main>
      )}

      {/* ==================== SECTION: CALL WAITER ==================== */}
      {activeSection === "waiter" && (
        <section aria-label="Waiter assistance" className="px-4 pt-4">
          <div className="surface-card flex flex-col gap-3 rounded-3xl p-5">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-zinc-500">{t.needWaiter}</p>
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                <span className="h-2 w-2 rounded-full bg-emerald-600" />
                {t.staffOnline}
              </span>
            </div>

            <button
              type="button"
              disabled={cooldownLeft > 0 || callingWaiter}
              onClick={() => handleCallWaiter("GENERAL")}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-rose-500 to-rose-700 px-4 py-3.5 text-sm font-bold text-white shadow-[0_6px_16px_-4px_rgba(220,38,38,0.45),inset_0_1px_0_rgba(255,255,255,0.28)] transition active:scale-[0.985] hover:brightness-105 disabled:bg-zinc-200 disabled:bg-none disabled:text-zinc-500 disabled:shadow-none"
            >
              {callingWaiter ? (
                <ButtonSpinner />
              ) : (
                <BellRing className="h-4 w-4" />
              )}
              {cooldownLeft > 0
                ? `${t.waiterCooldown} ${cooldownLeft}s`
                : t.callWaiterBtn}
            </button>

            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                disabled={cooldownLeft > 0 || callingWaiter}
                onClick={() => handleCallWaiter("WATER")}
                className="inline-flex items-center justify-center gap-1 rounded-xl border border-zinc-200 bg-[#FAF8F5] px-2 py-2.5 text-[11px] font-semibold text-zinc-800 transition hover:border-orange-400 disabled:opacity-50"
              >
                <Droplets className="h-3.5 w-3.5 text-sky-600" />
                {t.waterChip}
              </button>
              <button
                type="button"
                disabled={cooldownLeft > 0 || callingWaiter}
                onClick={() => handleCallWaiter("HELP")}
                className="inline-flex items-center justify-center gap-1 rounded-xl border border-zinc-200 bg-[#FAF8F5] px-2 py-2.5 text-[11px] font-semibold text-zinc-800 transition hover:border-orange-400 disabled:opacity-50"
              >
                <HelpCircle className="h-3.5 w-3.5 text-amber-600" />
                {t.helpChip}
              </button>
              <button
                type="button"
                disabled={cooldownLeft > 0 || callingWaiter}
                onClick={() => handleCallWaiter("BILL")}
                className="inline-flex items-center justify-center gap-1 rounded-xl border border-zinc-200 bg-[#FAF8F5] px-2 py-2.5 text-[11px] font-semibold text-zinc-800 transition hover:border-orange-400 disabled:opacity-50"
              >
                <Receipt className="h-3.5 w-3.5 text-emerald-600" />
                {t.billChip}
              </button>
            </div>

            {waiterBanner && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800">
                {waiterBanner}
              </div>
            )}
            {errorBanner && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">
                {errorBanner}
              </div>
            )}
          </div>
        </section>
      )}

      {/* ==================== SECTION: WIFI ==================== */}
      {activeSection === "wifi" && (
        <section className="px-4 pt-4">
          <GuestWifiPanel lang={lang} wifi={wifiState} />
        </section>
      )}

      {/* ==================== SECTION: GAMES ==================== */}
      {activeSection === "games" && (
        <section className="px-4 pt-4">
          <GuestGamesPanel lang={lang} unlocked={wifiState.unlocked} />
        </section>
      )}

      {/* ==================== SECTION: BILL & SPLIT ==================== */}
      {activeSection === "bill" && (
        <section className="px-4 pt-4">
          <GuestBillSplitPanel
            lang={lang}
            restaurantName={restaurant.name}
            vatPercent={restaurant.vatPercent}
            tableLabel={table.tableLabel}
            slug={restaurant.slug}
            qrToken={table.qrToken}
            sessionToken={session.sessionToken}
            bill={billState}
            payments={paymentsList}
            orderLines={billOrderLines}
            onRefresh={refreshSession}
          />
        </section>
      )}

      {/* ==================== SECTION: REVIEW ==================== */}
      {activeSection === "review" && (
        <section className="px-4 pt-4">
          <div className="surface-card rounded-3xl p-5">
            <GuestReviewCard
              lang={lang}
              slug={restaurant.slug}
              qrToken={table.qrToken}
              sessionToken={session.sessionToken}
              reviewSubmitted={reviewSubmitted}
              googleReviewUrl={restaurant.googleReviewUrl || null}
              onSubmitted={() => setReviewSubmitted(true)}
            />
          </div>
        </section>
      )}

      {/* ==================== SECTION: MENU & ORDER ==================== */}
      {activeSection === "menu" && (
        <>
          <div className="sticky top-0 z-20 mt-2 bg-[#FAF8F5]/85 px-4 pb-2 pt-2 backdrop-blur-md">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3.5 top-2.5 h-4 w-4 text-zinc-400" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t.searchPlaceholder}
                className="w-full rounded-full border border-zinc-200 bg-white py-2 pl-10 pr-4 text-sm text-zinc-900 shadow-xs placeholder:text-zinc-400 outline-none focus:border-orange-500"
              />
            </div>

            <div className="no-scrollbar mt-2.5 flex items-center gap-2 overflow-x-auto pb-1">
              <button
                type="button"
                onClick={() => setSelectedCategory("ALL")}
                className={`shrink-0 rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                  selectedCategory === "ALL"
                    ? "bg-zinc-900 text-white"
                    : "border border-zinc-200 bg-white text-zinc-600 hover:border-orange-400"
                }`}
              >
                {t.allCategories}
              </button>
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`shrink-0 rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                    selectedCategory === cat.id
                      ? "bg-zinc-900 text-white"
                      : "border border-zinc-200 bg-white text-zinc-600 hover:border-orange-400"
                  }`}
                >
                  {cat.name}
                </button>
              ))}
            </div>
          </div>

          <main className="space-y-3 px-4 pt-2">
            {filteredItems.map((item) => (
              <article
                key={item.id}
                onClick={() => openDishModal(item)}
                className={`flex items-start gap-3 rounded-2xl border bg-white p-3 shadow-xs transition ${
                  item.isAvailable
                    ? "cursor-pointer border-zinc-200 active:scale-[0.99] hover:border-orange-400"
                    : "cursor-not-allowed border-zinc-200 opacity-70"
                }`}
              >
                {item.imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={item.imageUrl}
                    alt={item.name}
                    className={`h-24 w-24 shrink-0 rounded-xl border border-zinc-100 object-cover ${
                      !item.isAvailable ? "grayscale" : ""
                    }`}
                  />
                ) : (
                  <div
                    className={`flex h-24 w-24 shrink-0 items-center justify-center rounded-xl ${
                      item.isAvailable
                        ? "bg-[#FFF7ED] text-[#C2410C]"
                        : "bg-zinc-100 text-zinc-400"
                    }`}
                  >
                    <UtensilsCrossed className="h-7 w-7" />
                  </div>
                )}

                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <div className="flex items-start justify-between gap-2">
                    <h2 className="text-sm font-bold text-zinc-900">
                      {item.name}
                    </h2>
                    {item.isAvailable ? (
                      <span className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-[#F4F1EC] px-2 py-0.5 text-[11px] font-semibold tabular-nums text-zinc-500">
                        ~{item.defaultPrepMins}m
                      </span>
                    ) : (
                      <span className="shrink-0 rounded-full bg-rose-100 px-2 py-0.5 text-[11px] font-semibold text-rose-700">
                        {t.outOfStock}
                      </span>
                    )}
                  </div>

                  {item.description && (
                    <p className="line-clamp-2 text-xs text-zinc-600">
                      {item.description}
                    </p>
                  )}

                  {item.ingredients && (
                    <p className="line-clamp-1 text-[11px] text-zinc-400">
                      {item.ingredients}
                    </p>
                  )}

                  <div className="flex items-center justify-between pt-1">
                    <span
                      className={`text-sm font-bold tabular-nums ${
                        item.isAvailable ? "text-zinc-900" : "text-zinc-400"
                      }`}
                    >
                      ৳{item.price.toFixed(0)}
                    </span>

                    {item.isAvailable ? (
                      <span className="inline-flex items-center gap-1 rounded-xl bg-[#C2410C] px-3 py-1 text-xs font-semibold text-white">
                        + Add
                      </span>
                    ) : (
                      <span className="rounded-xl bg-zinc-200 px-3 py-1 text-xs font-semibold text-zinc-500">
                        {t.unavailableBtn}
                      </span>
                    )}
                  </div>
                </div>
              </article>
            ))}
          </main>
        </>
      )}

      {/* Bottom Floating Cart Bar (visible across Hub & Menu when cart > 0) */}
      {totalCartItems > 0 && (
        <div className="fixed bottom-4 left-0 right-0 z-30 mx-auto max-w-md px-4 print:hidden">
          <button
            type="button"
            onClick={() => setCartOpen(true)}
            style={{ backgroundColor: restaurant.accentColor }}
            className="flex w-full items-center justify-between gap-3 rounded-2xl px-4 py-3.5 text-white shadow-lg transition active:scale-[0.99]"
          >
            <div className="flex items-center gap-3">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white text-xs font-extrabold tabular-nums text-[#C2410C]">
                {totalCartItems}
              </span>
              <span className="text-sm font-bold">{t.viewCart}</span>
            </div>
            <span className="text-sm font-extrabold tabular-nums">
              ৳{cartTotals.totalAmount.toFixed(0)}
            </span>
          </button>
        </div>
      )}

      {/* Dish Detail Bottom-Sheet Modal */}
      {activeDish && (
        <div
          onClick={() => setActiveDish(null)}
          className="fixed inset-0 z-50 mx-auto flex max-w-md flex-col justify-end bg-zinc-900/50 animate-modal-backdrop sm:justify-center sm:p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-h-[90vh] w-full overflow-y-auto rounded-t-3xl border-t border-zinc-200 bg-white shadow-2xl animate-modal-pop sm:rounded-3xl"
          >
            <div className="relative">
              {activeDish.imageUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={activeDish.imageUrl}
                  alt={activeDish.name}
                  className="h-48 w-full rounded-t-3xl object-cover"
                />
              ) : (
                <div className="flex h-36 w-full items-center justify-center rounded-t-3xl bg-[#FFF7ED] text-[#C2410C]">
                  <UtensilsCrossed className="h-10 w-10" />
                </div>
              )}
              <button
                type="button"
                onClick={() => setActiveDish(null)}
                aria-label="Close dish details"
                className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full bg-white text-zinc-900 shadow-md hover:bg-zinc-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-4 p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-xl font-extrabold text-zinc-900">
                    {activeDish.name}
                  </h2>
                  <p className="mt-0.5 inline-flex items-center gap-1 text-xs text-zinc-500">
                    <Clock className="h-3.5 w-3.5" />
                    Prep time ~{activeDish.defaultPrepMins}m
                  </p>
                </div>
                <span className="text-lg font-extrabold tabular-nums text-[#C2410C]">
                  ৳{activeDishUnitPrice.toFixed(0)}
                </span>
              </div>

              {activeDish.description && (
                <p className="text-sm leading-relaxed text-zinc-700">
                  {activeDish.description}
                </p>
              )}

              {activeDish.ingredients && (
                <div className="rounded-xl border border-zinc-200 bg-[#FAF8F5] p-3">
                  <p className="text-xs font-bold text-zinc-900">
                    {t.ingredients}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-zinc-600">
                    {activeDish.ingredients}
                  </p>
                </div>
              )}

              {activeDish.allergens && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-xs font-semibold text-zinc-500">
                    {t.allergens}:
                  </span>
                  {activeDish.allergens
                    .split(",")
                    .map((a) => a.trim())
                    .filter(Boolean)
                    .map((allergen) => (
                      <span
                        key={allergen}
                        className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-800"
                      >
                        {allergen}
                      </span>
                    ))}
                </div>
              )}

              {activeDish.variants.length > 0 && (
                <div>
                  <p className="mb-2 text-xs font-bold text-zinc-900">
                    {t.choosePortion}
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    {activeDish.variants.map((v) => {
                      const selected = selectedVariantId === v.id;
                      return (
                        <button
                          key={v.id}
                          type="button"
                          disabled={!v.isAvailable}
                          onClick={() => setSelectedVariantId(v.id)}
                          className={`flex items-center justify-between rounded-xl border px-3 py-2.5 text-xs font-semibold transition ${
                            selected
                              ? "border-2 border-[#EA580C] bg-[#FFF7ED] text-zinc-900"
                              : "border-zinc-200 bg-white text-zinc-700 hover:border-orange-300"
                          } disabled:opacity-40`}
                        >
                          <span>{v.name}</span>
                          <span
                            className={`tabular-nums ${
                              selected ? "text-[#C2410C]" : "text-zinc-500"
                            }`}
                          >
                            ৳{(activeDish.price + v.priceDelta).toFixed(0)}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <label className="block">
                <span className="mb-1 block text-xs font-bold text-zinc-900">
                  {t.specialNote}
                </span>
                <input
                  type="text"
                  value={dishNotes}
                  onChange={(e) => setDishNotes(e.target.value)}
                  placeholder={t.specialNotePlaceholder}
                  className="w-full rounded-xl border border-zinc-200 bg-[#FAF8F5] px-3 py-2 text-xs text-zinc-900 outline-none focus:border-orange-500 focus:bg-white"
                />
              </label>

              <div className="flex items-center gap-3 pt-1">
                <div className="flex items-center rounded-xl border border-zinc-200 bg-[#FAF8F5] p-1">
                  <button
                    type="button"
                    aria-label="Decrease quantity"
                    onClick={() => setDishQty((q) => Math.max(1, q - 1))}
                    className="rounded-lg p-2 text-zinc-800 hover:bg-white"
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <span className="w-8 text-center text-sm font-bold tabular-nums">
                    {dishQty}
                  </span>
                  <button
                    type="button"
                    aria-label="Increase quantity"
                    onClick={() => setDishQty((q) => Math.min(20, q + 1))}
                    className="rounded-lg p-2 text-zinc-800 hover:bg-white"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={addDishToCart}
                  className="btn-tactile-primary flex-1 rounded-xl px-4 py-3 text-sm font-bold"
                >
                  {t.addToCart} · ৳{(activeDishUnitPrice * dishQty).toFixed(0)}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Cart Checkout Sheet */}
      {cartOpen && (
        <div
          onClick={() => setCartOpen(false)}
          className="fixed inset-0 z-50 mx-auto flex max-w-md items-end justify-center bg-zinc-900/50 animate-modal-backdrop sm:items-center sm:p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-h-[90vh] w-full overflow-y-auto rounded-t-3xl bg-white p-5 shadow-2xl animate-modal-pop sm:rounded-3xl"
          >
            <div className="flex items-center justify-between border-b border-zinc-100 pb-3">
              <div className="flex items-center gap-2">
                <ShoppingBag className="h-5 w-5 text-[#C2410C]" />
                <h2 className="text-base font-extrabold text-zinc-900">
                  {t.yourCart}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setCartOpen(false)}
                className="rounded-full bg-zinc-100 p-1.5 text-zinc-500"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-3 divide-y divide-zinc-100">
              {cart.map((entry) => (
                <div
                  key={entry.key}
                  className="flex items-center justify-between gap-3 py-3"
                >
                  <div className="flex-1">
                    <p className="text-sm font-bold text-zinc-900">
                      {entry.name}
                    </p>
                    {entry.variantName && (
                      <p className="text-xs text-zinc-500">
                        {entry.variantName}
                      </p>
                    )}
                    {entry.specialInstructions && (
                      <p className="text-[11px] italic text-zinc-400">
                        &ldquo;{entry.specialInstructions}&rdquo;
                      </p>
                    )}
                    <p className="mt-0.5 text-xs font-bold tabular-nums text-[#C2410C]">
                      ৳{(entry.unitPrice * entry.quantity).toFixed(0)}
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-[#FAF8F5] p-1">
                    <button
                      type="button"
                      onClick={() => updateCartQty(entry.key, -1)}
                      className="rounded-lg p-1 text-zinc-700 hover:bg-white"
                    >
                      {entry.quantity === 1 ? (
                        <Trash2 className="h-3.5 w-3.5 text-rose-500" />
                      ) : (
                        <Minus className="h-3.5 w-3.5" />
                      )}
                    </button>
                    <span className="w-6 text-center text-xs font-bold tabular-nums">
                      {entry.quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => updateCartQty(entry.key, 1)}
                      className="rounded-lg p-1 text-zinc-700 hover:bg-white"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-3">
              <label className="mb-1 block text-xs font-bold text-zinc-700">
                {t.orderNotes}
              </label>
              <input
                type="text"
                value={orderNotes}
                onChange={(e) => setOrderNotes(e.target.value)}
                placeholder="e.g. Serve drinks first"
                className="w-full rounded-xl border border-zinc-200 bg-[#FAF8F5] px-3 py-2 text-xs outline-none focus:border-orange-500 focus:bg-white"
              />
            </div>

            <div className="mt-4 space-y-1.5 rounded-2xl border border-zinc-200 bg-[#FAF8F5] p-3.5 text-xs">
              <div className="flex justify-between text-zinc-600">
                <span>{t.subtotal}</span>
                <span className="tabular-nums">
                  ৳{cartTotals.subtotal.toFixed(2)}
                </span>
              </div>
              <div className="flex justify-between text-zinc-600">
                <span>
                  {t.vat} ({restaurant.vatPercent}%)
                </span>
                <span className="tabular-nums">
                  ৳{cartTotals.taxAmount.toFixed(2)}
                </span>
              </div>
              <div className="flex justify-between border-t border-zinc-200 pt-1.5 text-sm font-extrabold text-zinc-900">
                <span>{t.total}</span>
                <span className="tabular-nums">
                  ৳{cartTotals.totalAmount.toFixed(0)}
                </span>
              </div>
            </div>

            <p className="mt-3 text-center text-[11px] text-zinc-500">
              {t.staffNote}
            </p>

            <button
              type="button"
              disabled={submittingOrder || cart.length === 0}
              onClick={handleSubmitOrder}
              className="btn-tactile-primary mt-3 inline-flex w-full items-center justify-center gap-2 rounded-2xl py-3.5 text-sm font-extrabold disabled:opacity-50"
            >
              {submittingOrder && <ButtonSpinner />}
              {submittingOrder ? t.placingOrder : t.placeOrder}
            </button>
          </div>
        </div>
      )}

      {/* Active Orders Sheet */}
      {ordersSheetOpen && (
        <div
          onClick={() => setOrdersSheetOpen(false)}
          className="fixed inset-0 z-50 mx-auto flex max-w-md items-end justify-center bg-zinc-900/50 animate-modal-backdrop sm:items-center sm:p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-h-[88vh] w-full overflow-y-auto rounded-t-3xl bg-white p-5 shadow-2xl animate-modal-pop sm:rounded-3xl"
          >
            <div className="flex items-center justify-between border-b border-zinc-100 pb-3">
              <div>
                <h2 className="text-base font-extrabold text-zinc-900">
                  {t.myOrders} — {table.tableLabel}
                </h2>
                <p className="text-[11px] text-zinc-500">
                  Scan QR anytime to resume this screen
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={refreshSession}
                  className="rounded-full bg-zinc-100 p-1.5 text-zinc-600"
                  title="Refresh"
                >
                  <RefreshCw className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setOrdersSheetOpen(false)}
                  className="rounded-full bg-zinc-100 p-1.5 text-zinc-500"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {ordersList.length === 0 ? (
              <p className="py-8 text-center text-sm text-zinc-500">
                {t.noOrders}
              </p>
            ) : (
              <div className="mt-4 space-y-3">
                {ordersList.map((order) => {
                  const progressStep = getOrderProgressStep(order.status);
                  const isCancelled = order.status === "CANCELLED";
                  const progressSteps =
                    lang === "bn"
                      ? ["অর্ডার", "কনফার্মড", "রান্না", "রেডি"]
                      : ["Pending", "Confirmed", "Preparing", "Ready"];

                  return (
                    <div
                      key={order.id}
                      className="rounded-2xl border border-zinc-200 bg-[#FAF8F5] p-4"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-sm font-extrabold tabular-nums text-zinc-900">
                          Order #{order.orderNumber}
                        </span>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                            isCancelled
                              ? "bg-rose-100 text-rose-700"
                              : order.status === "READY" || order.status === "SERVED"
                                ? "bg-emerald-100 text-emerald-800"
                                : order.status === "PREPARING"
                                  ? "bg-sky-100 text-sky-800"
                                  : "bg-amber-100 text-amber-800"
                          }`}
                        >
                          {t.statusLabels[order.status] || order.status}
                        </span>
                      </div>

                      {!isCancelled && (
                        <div className="mt-3">
                          <div className="grid grid-cols-4 gap-1.5">
                            {progressSteps.map((stepLabel, idx) => {
                              const reached = progressStep >= idx;
                              const active =
                                progressStep === idx && order.status !== "SERVED";
                              return (
                                <div key={stepLabel} className="space-y-1">
                                  <div
                                    className={`h-1.5 rounded-full transition-all ${
                                      reached
                                        ? order.status === "READY" ||
                                          order.status === "SERVED"
                                          ? "bg-emerald-500"
                                          : "bg-[#EA580C]"
                                        : "bg-zinc-200"
                                    } ${active ? "animate-pulse" : ""}`}
                                  />
                                  <p
                                    className={`text-center text-[10px] font-semibold ${
                                      reached ? "text-zinc-900" : "text-zinc-400"
                                    }`}
                                  >
                                    {stepLabel}
                                  </p>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {order.estimatedPrepMins &&
                        !isCancelled &&
                        order.status !== "SERVED" && (
                          <p className="mt-2 inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
                            <Clock className="h-3.5 w-3.5" />
                            Est. ready in ~{order.estimatedPrepMins} mins
                          </p>
                        )}

                      <ul className="mt-2.5 space-y-1 border-t border-zinc-200 pt-2 text-xs text-zinc-700">
                        {order.items.map((line) => (
                          <li key={line.id} className="flex justify-between">
                            <span>
                              {line.quantity}× {line.nameSnapshot}
                              {line.variantNameSnapshot
                                ? ` (${line.variantNameSnapshot})`
                                : ""}
                            </span>
                            <span className="font-semibold tabular-nums">
                              ৳
                              {(
                                Number(line.unitPriceSnapshot) * line.quantity
                              ).toFixed(0)}
                            </span>
                          </li>
                        ))}
                      </ul>

                      <div className="mt-2 flex justify-between border-t border-zinc-200 pt-2 text-xs font-extrabold text-zinc-900">
                        <span>{t.total}</span>
                        <span className="tabular-nums">
                          ৳{Number(order.totalAmount).toFixed(0)}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
