"use client";

import {
  BellRing,
  ChevronRight,
  Clock,
  CircleEllipsis,
  Plus,
  Receipt,
  Search,
  ShoppingBag,
  Trash2,
  Utensils,
  UtensilsCrossed,
} from "lucide-react";
import {
  type CSSProperties,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  type BillLineReference,
  GuestBillSplitPanel,
  type GuestPaymentDTO,
  GuestReviewCard,
} from "@/components/guest-bill-review-modal";
import { GuestWifiPanel } from "@/components/guest-lounge-modal";
import { GuestGamesPanel } from "@/components/guest-mini-games";
import { GuestOrdersPanel } from "@/components/guest-orders-panel";
import { ThemeToggle } from "@/components/theme-toggle";
import { Notice, Sheet, Stepper } from "@/components/ui/app-kit";
import { ButtonSpinner } from "@/components/ui/loaders";
import { GUEST_COPY, guestError, type GuestLang } from "@/lib/guest-copy";
import type {
  GuestWifiPayload,
  SessionBillSummary,
} from "@/lib/guest-experience";
import { formatTaka, readableInk } from "@/lib/money";
import { calculateOrderTotals } from "@/lib/order-pricing";
import { cn } from "@/lib/utils";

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

type GuestTab = "menu" | "orders" | "bill" | "waiter" | "more";
type WaiterCall = "GENERAL" | "WATER" | "HELP" | "BILL";

const TABS: { id: GuestTab; icon: typeof Receipt }[] = [
  { id: "menu", icon: UtensilsCrossed },
  { id: "orders", icon: Clock },
  { id: "bill", icon: Receipt },
  { id: "waiter", icon: BellRing },
  { id: "more", icon: CircleEllipsis },
];

const WAITER_CALLS: WaiterCall[] = ["GENERAL", "WATER", "HELP", "BILL"];
const LANG_STORAGE_KEY = "tableos-guest-lang";
/** The API refuses more than this many of one dish. */
const MAX_LINE_QTY = 30;

/** Shows nothing when a dish has no photo or the photo fails to load. */
function DishPhoto({
  src,
  className,
  first = false,
}: {
  src: string | null;
  className: string;
  /** The photo at the top of the page, which should not wait. */
  first?: boolean;
}) {
  const [failed, setFailed] = useState(false);
  if (!src || failed) return null;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt=""
      loading={first ? "eager" : "lazy"}
      fetchPriority={first ? "high" : undefined}
      decoding="async"
      ref={(img) => {
        // The error can happen before React is ready to hear it.
        if (img?.complete && img.naturalWidth === 0) setFailed(true);
      }}
      onError={() => setFailed(true)}
      className={cn("shrink-0 object-cover", className)}
    />
  );
}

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
  const [lang, setLang] = useState<GuestLang>("en");
  const t = GUEST_COPY[lang];

  const [activeTab, setActiveTab] = useState<GuestTab>("menu");

  const [selectedCategory, setSelectedCategory] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [menuItemsState, setMenuItemsState] = useState<GuestMenuItem[]>(items);
  const [ordersList, setOrdersList] = useState<GuestOrder[]>(initialOrders);
  const [sessionClosed, setSessionClosed] = useState(
    session.status === "CLOSED",
  );
  const unanswered = useRef<{ content: string; requestId?: string } | null>(null);
  const [refreshFailed, setRefreshFailed] = useState(false);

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
      refundDue: 0,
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
  const [callingType, setCallingType] = useState<WaiterCall | null>(null);
  const [waiterCalled, setWaiterCalled] = useState(false);
  const [callError, setCallError] = useState<string | null>(null);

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
  const [orderError, setOrderError] = useState<string | null>(null);
  const [sentOrderNumber, setSentOrderNumber] = useState<number | null>(null);
  const [orderNotes, setOrderNotes] = useState("");
  const [submittingOrder, setSubmittingOrder] = useState(false);

  useEffect(() => {
    try {
      if (window.localStorage.getItem(LANG_STORAGE_KEY) === "bn") setLang("bn");
    } catch {
      // Ignore storage errors on restricted mobile browsers.
    }
  }, []);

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
        setRefreshFailed(false);
        setOrdersList(data.orders || []);
        if (data.wifi) setWifiState(data.wifi);
        if (data.bill) setBillState(data.bill);
        if (Array.isArray(data.payments)) setPaymentsList(data.payments);
        if (typeof data.reviewSubmitted === "boolean") {
          setReviewSubmitted(data.reviewSubmitted);
        }
        if (
          data.itemAvailability &&
          typeof data.itemAvailability === "object"
        ) {
          const map = data.itemAvailability as Record<string, boolean>;
          setMenuItemsState((prev) =>
            prev.map((item) =>
              item.id in map ? { ...item, isAvailable: map[item.id] } : item,
            ),
          );
        }
      }
    } catch {
      setRefreshFailed(true);
    }
  }, [restaurant.slug, table.qrToken, session.sessionToken]);

  const hasLiveOrders = useMemo(
    () =>
      ordersList.some((o) => o.status !== "SERVED" && o.status !== "CANCELLED"),
    [ordersList],
  );

  // Wi-Fi opens on the same step, but not every restaurant offers Wi-Fi.
  const orderConfirmed =
    wifiState.unlocked ||
    ordersList.some(
      (o) => o.status !== "PENDING_CONFIRMATION" && o.status !== "CANCELLED",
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

  // A refresh must come back to this visit and never start a new one. Only the
  // plain address on the printed QR code does that.
  useEffect(() => {
    const url = new URL(window.location.href);
    if (url.searchParams.get("visit") === session.id) return;
    url.searchParams.set("visit", session.id);
    window.history.replaceState(null, "", url);
  }, [session.id]);

  // Phones pause timers in the background, so check as soon as the guest is back.
  useEffect(() => {
    if (sessionClosed) return;
    const onVisible = () => {
      if (document.visibilityState === "visible") void refreshSession();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [refreshSession, sessionClosed]);

  useEffect(() => {
    if (sessionClosed) return;
    const interval = setInterval(
      refreshSession,
      hasLiveOrders ? 5_000 : 12_000,
    );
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

  const menuSections = useMemo(
    () =>
      categories
        .map((category) => ({
          ...category,
          dishes: filteredItems.filter((i) => i.categoryId === category.id),
        }))
        .filter((section) => section.dishes.length > 0),
    [categories, filteredItems],
  );

  const visibleCategories = useMemo(() => {
    const used = new Set(menuItemsState.map((item) => item.categoryId));
    return categories.filter((category) => used.has(category.id));
  }, [categories, menuItemsState]);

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

  function openTab(tab: GuestTab) {
    setActiveTab(tab);
    setSentOrderNumber(null);
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  function switchLang() {
    const next = lang === "en" ? "bn" : "en";
    setLang(next);
    try {
      window.localStorage.setItem(LANG_STORAGE_KEY, next);
    } catch {
      // Ignore storage errors.
    }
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
          c.key === key
            ? { ...c, quantity: Math.min(MAX_LINE_QTY, c.quantity + dishQty) }
            : c,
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

  function setCartQty(key: string, quantity: number) {
    setOrderError(null);
    setCart((prev) =>
      prev
        .map((c) => (c.key === key ? { ...c, quantity } : c))
        .filter((c) => c.quantity > 0),
    );
  }

  async function handleCallWaiter(callType: WaiterCall) {
    if (cooldownLeft > 0 || callingType) return;
    setCallingType(callType);
    setCallError(null);
    setWaiterCalled(false);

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
        setCallError(guestError(data.error, lang, t.callFailed));
        return;
      }

      setCooldownLeft(data.cooldownSeconds || 45);
      setWaiterCalled(true);
    } catch {
      setCallError(t.network);
    } finally {
      setCallingType(null);
    }
  }

  async function handleSubmitOrder() {
    if (cart.length === 0 || submittingOrder) return;
    setSubmittingOrder(true);
    setOrderError(null);

    const order = {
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
    };
    // Sending the same cart again keeps its id, so a lost answer on a weak
    // connection does not cook everything twice.
    const content = JSON.stringify(order);
    if (unanswered.current?.content !== content) {
      unanswered.current = { content, requestId: crypto.randomUUID?.() };
    }
    const { requestId } = unanswered.current;

    try {
      const res = await fetch("/api/guest/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...order, requestId }),
      });
      const data = await res.json();
      if (res.status === 409 && data.sessionClosed) {
        setSessionClosed(true);
        return;
      }
      if (!res.ok) {
        setOrderError(guestError(data.error, lang, t.orderFailed));
        void refreshSession();
        return;
      }

      unanswered.current = null;
      setOrdersList((prev) => [
        data.order,
        ...prev.filter((old) => old.id !== data.order.id),
      ]);
      setCart([]);
      setOrderNotes("");
      setCartOpen(false);
      openTab("orders");
      setSentOrderNumber(data.order.orderNumber);
      void refreshSession();
    } catch {
      setOrderError(t.network);
    } finally {
      setSubmittingOrder(false);
    }
  }

  const themeStyle = {
    "--brand": restaurant.accentColor,
    "--brand-ink": readableInk(restaurant.accentColor),
  } as CSSProperties;

  if (sessionClosed) {
    return (
      <div className="app-screen" lang={lang} style={themeStyle}>
        <main className="mx-auto max-w-xl space-y-6 px-4 py-12">
          <div className="space-y-2">
            <h1 className="type-title">{t.closedTitle}</h1>
            <p className="text-(--text-muted)">{t.closedText}</p>
          </div>
          {billState.totalAmount > 0 && (
            <p className="flex justify-between gap-4 border-y border-(--border-subtle) py-3 font-semibold">
              <span>{t.closedBill}</span>
              <span className="tabular-nums">
                {formatTaka(billState.totalAmount)}
              </span>
            </p>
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
        </main>
      </div>
    );
  }

  const activeDishVariant = activeDish?.variants.find(
    (v) => v.id === selectedVariantId,
  );
  const activeDishUnitPrice =
    (activeDish?.price || 0) + (activeDishVariant?.priceDelta || 0);
  const liveOrders = ordersList.filter(
    (o) => o.status !== "SERVED" && o.status !== "CANCELLED",
  );
  // Kept off the other tabs, where it would cover their own buttons.
  const showCartBar =
    totalCartItems > 0 && (activeTab === "menu" || activeTab === "orders");
  const soldOutIds = new Set(
    menuItemsState.filter((i) => !i.isAvailable).map((i) => i.id),
  );
  // One real dish sets the mood at the top of the menu.
  const coverPhoto =
    menuItemsState.find((i) => i.imageUrl && i.isAvailable)?.imageUrl ?? null;
  const categoryPhotos = new Map<string, string>();
  for (const item of menuItemsState) {
    if (item.imageUrl && !categoryPhotos.has(item.categoryId)) {
      categoryPhotos.set(item.categoryId, item.imageUrl);
    }
  }
  const pageTitle = {
    menu: restaurant.name,
    orders: t.orders,
    bill: t.nav.bill,
    waiter: t.waiterTitle,
    more: t.moreTitle,
  }[activeTab];

  return (
    <div
      className={cn(
        "app-screen print:pb-0",
        showCartBar
          ? "pb-[calc(10rem+env(safe-area-inset-bottom))]"
          : "pb-[calc(6rem+env(safe-area-inset-bottom))]",
      )}
      lang={lang}
      style={themeStyle}
    >
      <header
        className={cn(
          "guest-head print:hidden",
          activeTab === "menu" && "is-menu",
        )}
      >
        <div className="mx-auto max-w-3xl px-4 pt-3">
          <div className="flex items-center gap-2">
            {restaurant.logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={restaurant.logoUrl}
                alt=""
                className="h-10 w-10 shrink-0 rounded-[10px] object-contain"
              />
            ) : (
              <span
                aria-hidden
                className="grid h-10 w-10 shrink-0 place-items-center rounded-[10px] bg-(--brand) text-(--brand-ink)"
              >
                <Utensils className="h-5 w-5" />
              </span>
            )}
            <p className="min-w-0 flex-1 font-semibold leading-tight">
              {table.tableLabel}
            </p>
            <button
              type="button"
              onClick={switchLang}
              lang={lang === "en" ? "bn" : "en"}
              className="ui-button type-small min-h-11! shrink-0 px-3!"
            >
              {t.otherLang}
            </button>
            <ThemeToggle className="h-11 w-11 shrink-0 border-(--border-control)" />
          </div>
          <div className="relative mt-4 flex items-center gap-4">
            <h1 className="type-title min-w-0 flex-1 wrap-anywhere">
              {pageTitle}
            </h1>
            {activeTab === "menu" &&
              coverPhoto &&
              restaurant.name.length <= 28 && (
                <DishPhoto src={coverPhoto} className="guest-plate" first />
              )}
          </div>
        </div>
      </header>

      <div className="mx-auto mt-4 max-w-3xl space-y-3 px-4 empty:hidden print:hidden">
        {table.isReserved && activeTab === "menu" && (
          <Notice tone="warn">{t.reserved}</Notice>
        )}
        {refreshFailed && <Notice tone="warn">{t.stale}</Notice>}
        {activeTab === "menu" && liveOrders.length > 0 && (
          <button
            type="button"
            onClick={() => openTab("orders")}
            className="ui-notice min-h-14 w-full items-center! text-left"
          >
            <Clock aria-hidden className="wait-clock mt-0! h-5 w-5" />
            <span className="min-w-0 flex-1">
              <span className="font-semibold">
                {t.order} #{liveOrders[0].orderNumber}
              </span>{" "}
              {t.status[liveOrders[0].status] || liveOrders[0].status}
            </span>
            <ChevronRight aria-hidden className="mt-0! h-5 w-5" />
          </button>
        )}
      </div>

      {activeTab === "menu" && (
        <main className="mx-auto max-w-3xl">
          {menuItemsState.length === 0 ? (
            <div className="space-y-4 px-4 py-8">
              <p>{t.emptyMenu}</p>
              <button
                type="button"
                onClick={() => openTab("waiter")}
                className="ui-button is-primary"
              >
                {t.callWaiter}
              </button>
            </div>
          ) : (
            <>
              <div className="sticky top-0 z-20 bg-(--bg-warm) pb-3 pt-3">
                <div className="relative px-4">
                  <Search
                    aria-hidden
                    className="pointer-events-none absolute left-8 top-3.5 h-5 w-5 text-(--text-muted)"
                  />
                  <input
                    type="search"
                    enterKeyHint="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    aria-label={t.search}
                    placeholder={t.search}
                    className="ui-input pl-11!"
                  />
                </div>
                {visibleCategories.length > 1 && (
                  <div
                    role="group"
                    aria-label={t.categories}
                    className="no-scrollbar mt-3 flex gap-2 overflow-x-auto px-4 py-1"
                  >
                    {[{ id: "ALL", name: t.all }, ...visibleCategories].map(
                      (category) => (
                        <button
                          key={category.id}
                          type="button"
                          aria-pressed={selectedCategory === category.id}
                          onClick={() => setSelectedCategory(category.id)}
                          className={cn(
                            "ui-choice flex shrink-0 items-center gap-2 rounded-full! whitespace-nowrap",
                            categoryPhotos.has(category.id) && "pl-1!",
                          )}
                        >
                          <DishPhoto
                            src={categoryPhotos.get(category.id) ?? null}
                            className="h-9 w-9 rounded-full"
                          />
                          {category.name}
                        </button>
                      ),
                    )}
                  </div>
                )}
              </div>

              {menuSections.length === 0 ? (
                <div role="status" className="space-y-4 px-4 py-6">
                  <p>
                    {t.noMatch} &ldquo;{searchQuery.trim()}&rdquo;
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery("");
                      setSelectedCategory("ALL");
                    }}
                    className="ui-button"
                  >
                    {t.clearSearch}
                  </button>
                </div>
              ) : (
                <div className="space-y-8 px-4 pt-2">
                  {menuSections.map((section) => (
                    <section
                      key={section.id}
                      aria-labelledby={`c-${section.id}`}
                    >
                      <h2 id={`c-${section.id}`} className="type-title">
                        {section.name}
                      </h2>
                      <ul className="mt-3 grid gap-3 sm:grid-cols-2">
                        {section.dishes.map((item) => (
                          <li key={item.id} className="dish-card">
                            <DishPhoto
                              src={item.imageUrl}
                              className={cn(
                                "w-28 self-stretch",
                                !item.isAvailable && "opacity-50 grayscale",
                              )}
                            />
                            <div className="flex min-w-0 flex-1 flex-col p-3">
                              <h3 className="font-semibold leading-snug">
                                {item.isAvailable ? (
                                  <button
                                    type="button"
                                    onClick={() => openDishModal(item)}
                                    className="text-left after:absolute after:inset-0"
                                  >
                                    {item.name}
                                  </button>
                                ) : (
                                  item.name
                                )}
                              </h3>
                              {item.description && (
                                <p className="type-small mt-1 line-clamp-2 text-(--text-muted)">
                                  {item.description}
                                </p>
                              )}
                              <div className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-1 pt-2">
                                <span className="font-semibold tabular-nums">
                                  {formatTaka(item.price)}
                                </span>
                                {item.isAvailable ? (
                                  <>
                                    <span className="type-small text-(--text-muted)">
                                      {t.minutes(item.defaultPrepMins)}
                                    </span>
                                    <span
                                      aria-hidden
                                      className="type-small ml-auto flex items-center gap-1 rounded-full bg-(--brand) ring-1 ring-(--border-subtle) py-1.5 pl-2 pr-3 font-semibold text-(--brand-ink)"
                                    >
                                      <Plus className="h-4 w-4" />
                                      {t.add}
                                    </span>
                                  </>
                                ) : (
                                  <span className="type-small rounded-lg bg-(--danger-bg) px-2 py-0.5 font-semibold text-(--danger-text)">
                                    {t.soldOut}
                                  </span>
                                )}
                              </div>
                            </div>
                          </li>
                        ))}
                      </ul>
                    </section>
                  ))}
                </div>
              )}
            </>
          )}
        </main>
      )}

      {activeTab === "orders" && (
        <main className="mx-auto max-w-3xl space-y-4 px-4 pt-4">
          {sentOrderNumber !== null && (
            <Notice tone="ok">{t.orderSent(sentOrderNumber)}</Notice>
          )}
          <GuestOrdersPanel
            lang={lang}
            orders={ordersList}
            onOpenMenu={() => openTab("menu")}
            onOpenGames={() => {
              openTab("more");
              requestAnimationFrame(() =>
                document.getElementById("table-games")?.scrollIntoView(),
              );
            }}
          />
        </main>
      )}

      {activeTab === "bill" && (
        <main className="mx-auto max-w-xl px-4 pt-4">
          {hasPlacedOrder || billState.refundDue > 0 ? (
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
          ) : (
            <GuestOrdersPanel
              lang={lang}
              orders={[]}
              onOpenMenu={() => openTab("menu")}
            />
          )}
        </main>
      )}

      {activeTab === "waiter" && (
        <main className="mx-auto max-w-xl space-y-3 px-4 pt-4">
          {WAITER_CALLS.map((type) => (
            <button
              key={type}
              type="button"
              disabled={cooldownLeft > 0 || callingType !== null}
              onClick={() => handleCallWaiter(type)}
              className={cn(
                "ui-button min-h-14! w-full",
                type === "GENERAL" && "is-primary",
              )}
            >
              {callingType === type && <ButtonSpinner />}
              {t.calls[type]}
            </button>
          ))}
          {waiterCalled && <Notice tone="ok">{t.waiterCalled}</Notice>}
          {callError && <Notice tone="danger">{callError}</Notice>}
          {cooldownLeft > 0 && (
            <p className="text-(--text-muted) tabular-nums">
              {t.callAgain(cooldownLeft)}
            </p>
          )}
        </main>
      )}

      {activeTab === "more" && (
        <main className="mx-auto max-w-xl space-y-10 px-4 pt-4">
          <GuestWifiPanel lang={lang} wifi={wifiState} />
          <GuestGamesPanel lang={lang} unlocked={orderConfirmed} />
          <GuestReviewCard
            lang={lang}
            slug={restaurant.slug}
            qrToken={table.qrToken}
            sessionToken={session.sessionToken}
            locked={!hasPlacedOrder}
            reviewSubmitted={reviewSubmitted}
            googleReviewUrl={restaurant.googleReviewUrl || null}
            onSubmitted={() => setReviewSubmitted(true)}
          />
        </main>
      )}

      <div className="fixed inset-x-0 bottom-0 z-30 print:hidden">
        {showCartBar && (
          <div className="mx-auto max-w-3xl px-4 pb-3">
            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="cart-bar ui-button is-primary min-h-14! w-full justify-between! shadow-lg"
            >
              <span className="flex items-center gap-2">
                {/* A new key replays the hop, so adding a dish is felt down here. */}
                <ShoppingBag
                  key={totalCartItems}
                  aria-hidden
                  className="cart-hop h-5 w-5"
                />
                {t.viewCart} ({totalCartItems})
              </span>
              <span className="tabular-nums">
                {formatTaka(cartTotals.totalAmount)}
              </span>
            </button>
          </div>
        )}
        <nav
          aria-label={t.navLabel}
          className="border-t border-(--border-subtle) bg-(--surface) pb-[env(safe-area-inset-bottom)]"
        >
          <ul className="mx-auto flex max-w-3xl">
            {TABS.map(({ id, icon: Icon }) => {
              const active = activeTab === id;
              return (
                <li key={id} className="flex-1">
                  <button
                    type="button"
                    onClick={() => openTab(id)}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "type-small relative flex h-16 w-full flex-col items-center justify-center gap-0.5 border-t-2 focus-visible:outline-offset-[-4px]!",
                      active
                        ? "border-(--accent-text) font-semibold text-(--accent-text)"
                        : "border-transparent text-(--text-muted)",
                    )}
                  >
                    <Icon aria-hidden className="h-5 w-5" />
                    {t.nav[id]}
                    {id === "orders" && liveOrders.length > 0 && (
                      <span className="absolute left-1/2 top-1 ml-2 grid h-5 min-w-5 place-items-center rounded-full bg-(--accent-contrast) px-1 leading-none text-(--photo-ink) tabular-nums">
                        {liveOrders.length}
                      </span>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>
      </div>

      {activeDish && (
        <Sheet
          title={activeDish.name}
          closeLabel={t.close}
          onClose={() => setActiveDish(null)}
          footer={
            <div className="flex items-center gap-3">
              <Stepper
                label={t.quantity}
                value={dishQty}
                min={1}
                max={20}
                onChange={setDishQty}
                decreaseLabel={t.less}
                increaseLabel={t.more}
              />
              <button
                type="button"
                onClick={addDishToCart}
                className="ui-button is-primary flex-1 px-2!"
              >
                <span>
                  {t.addToCart}{" "}
                  <span className="whitespace-nowrap tabular-nums">
                    {formatTaka(activeDishUnitPrice * dishQty)}
                  </span>
                </span>
              </button>
            </div>
          }
        >
          <div className="space-y-5">
            <DishPhoto
              key={activeDish.id}
              src={activeDish.imageUrl}
              className="h-48 w-full rounded-xl"
            />
            <div className="space-y-2">
              <p className="flex flex-wrap items-baseline gap-x-3">
                <span className="font-semibold tabular-nums">
                  {formatTaka(activeDishUnitPrice)}
                </span>
                <span className="type-small text-(--text-muted)">
                  {t.minutes(activeDish.defaultPrepMins)}
                </span>
              </p>
              {activeDish.description && <p>{activeDish.description}</p>}
              {activeDish.ingredients && (
                <p className="type-small text-(--text-muted)">
                  {t.ingredients}: {activeDish.ingredients}
                </p>
              )}
            </div>
            {activeDish.allergens && (
              <Notice tone="warn">
                <span className="font-semibold">{t.allergens}:</span>{" "}
                {activeDish.allergens}
              </Notice>
            )}
            {activeDish.variants.length > 0 && (
              <fieldset>
                <legend className="font-semibold">{t.portion}</legend>
                <div className="mt-2 space-y-2">
                  {activeDish.variants.map((variant) => (
                    <button
                      key={variant.id}
                      type="button"
                      disabled={!variant.isAvailable}
                      aria-pressed={selectedVariantId === variant.id}
                      onClick={() => setSelectedVariantId(variant.id)}
                      className="ui-choice flex min-h-12! w-full items-center justify-between gap-4 text-left"
                    >
                      <span className="min-w-0">{variant.name}</span>
                      <span className="shrink-0 tabular-nums">
                        {variant.isAvailable
                          ? formatTaka(activeDish.price + variant.priceDelta)
                          : t.soldOut}
                      </span>
                    </button>
                  ))}
                </div>
              </fieldset>
            )}
            <label className="block">
              <span className="font-semibold">{t.dishNote}</span>
              <input
                type="text"
                maxLength={200}
                value={dishNotes}
                onChange={(e) => setDishNotes(e.target.value)}
                placeholder={t.dishNoteHint}
                className="ui-input mt-2"
              />
            </label>
          </div>
        </Sheet>
      )}

      {cartOpen && (
        <Sheet
          title={t.cart}
          closeLabel={t.close}
          onClose={() => setCartOpen(false)}
          footer={
            cart.length > 0 && (
              <div className="space-y-3">
                {orderError && <Notice tone="danger">{orderError}</Notice>}
                <button
                  type="button"
                  disabled={submittingOrder}
                  onClick={handleSubmitOrder}
                  className="ui-button is-primary min-h-14! w-full"
                >
                  {submittingOrder && <ButtonSpinner />}
                  {submittingOrder ? t.placing : t.placeOrder}
                  <span className="tabular-nums">
                    {formatTaka(cartTotals.totalAmount)}
                  </span>
                </button>
                <p className="type-small text-(--text-muted)">{t.placeHint}</p>
              </div>
            )
          }
        >
          {cart.length === 0 ? (
            <p className="py-6">{t.cartEmpty}</p>
          ) : (
            <>
              <ul>
                {cart.map((entry) => (
                  <li
                    key={entry.key}
                    className="border-b border-(--border-subtle) py-4 first:pt-0"
                  >
                    <p className="font-semibold leading-snug">{entry.name}</p>
                    {entry.variantName && (
                      <p className="type-small text-(--text-muted)">
                        {entry.variantName}
                      </p>
                    )}
                    {entry.specialInstructions && (
                      <p className="type-small text-(--text-muted)">
                        &ldquo;{entry.specialInstructions}&rdquo;
                      </p>
                    )}
                    {soldOutIds.has(entry.menuItemId) && (
                      <p className="type-small font-semibold text-(--danger-text)">
                        {t.cartSoldOut}
                      </p>
                    )}
                    <div className="mt-2 flex items-center justify-between gap-3">
                      <Stepper
                        label={`${t.quantity}, ${entry.name}`}
                        value={entry.quantity}
                        max={MAX_LINE_QTY}
                        onChange={(next) => setCartQty(entry.key, next)}
                        decreaseLabel={entry.quantity === 1 ? t.remove : t.less}
                        increaseLabel={t.more}
                        decreaseIcon={
                          entry.quantity === 1 ? (
                            <Trash2 aria-hidden className="h-4 w-4" />
                          ) : undefined
                        }
                      />
                      <span className="font-semibold tabular-nums">
                        {formatTaka(entry.unitPrice * entry.quantity)}
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
              <label className="mt-5 block">
                <span className="font-semibold">{t.orderNote}</span>
                <input
                  type="text"
                  maxLength={250}
                  value={orderNotes}
                  onChange={(e) => setOrderNotes(e.target.value)}
                  placeholder={t.orderNoteHint}
                  className="ui-input mt-2"
                />
              </label>
              <dl className="mt-5 space-y-1">
                <div className="flex justify-between gap-4 text-(--text-muted)">
                  <dt>{t.subtotal}</dt>
                  <dd className="tabular-nums">
                    {formatTaka(cartTotals.subtotal)}
                  </dd>
                </div>
                <div className="flex justify-between gap-4 text-(--text-muted)">
                  <dt>
                    {t.vat} ({restaurant.vatPercent}%)
                  </dt>
                  <dd className="tabular-nums">
                    {formatTaka(cartTotals.taxAmount)}
                  </dd>
                </div>
                <div className="flex justify-between gap-4 font-semibold">
                  <dt>{t.total}</dt>
                  <dd className="tabular-nums">
                    {formatTaka(cartTotals.totalAmount)}
                  </dd>
                </div>
              </dl>
            </>
          )}
        </Sheet>
      )}
    </div>
  );
}
