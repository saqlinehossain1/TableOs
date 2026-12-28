const plural = (n: number, one: string, many: string) =>
  `${n} ${n === 1 ? one : many}`;

export const KITCHEN_COPY = {
  en: {
    title: (n: number) => (n === 0 ? "Nothing to cook" : `${plural(n, "order", "orders")} to cook`),
    lanes: { CONFIRMED: "New", PREPARING: "Cooking", READY: "Ready" },
    views: "Kitchen views",
    empty: {
      CONFIRMED: "New orders show up here once a waiter confirms them.",
      PREPARING: "Nothing is cooking right now.",
      READY: "No food is waiting for a waiter.",
    },
    promised: (n: number) => `of ${n} min`,
    late: (n: number) => `${n} min late`,
    tableNote: "Note",
    start: "Start cooking",
    started: (n: number) => `Order #${n} is cooking.`,
    ready: "Food is ready",
    readyDone: (n: number) => `Order #${n} is ready. The waiter can see it now.`,
    cancel: "Cancel",
    cancelTitle: (n: number) => `Cancel order #${n}?`,
    cancelText: "The guest will see it as cancelled. This cannot be undone.",
    cancelYes: "Cancel order",
    cancelled: (n: number) => `Order #${n} is cancelled.`,
    gone: (orders: string) =>
      `Off the list: ${orders}. Someone else cancelled it or closed the table. Check before you cook more.`,
    gotIt: "Got it",
    served: (n: number) => `Served recently (${n})`,
    stock: "Sold-out dishes",
    stockHint: "Guests cannot order a dish that is sold out.",
    search: "Search dishes",
    all: "All dishes",
    soldOut: "Sold out",
    markOut: "Mark sold out",
    putBack: "Put back",
    outDone: (dish: string) => `${dish} is sold out.`,
    backDone: (dish: string) => `${dish} is back on the menu.`,
    noDishes: "The menu has no dishes yet.",
    noneOut: "Nothing is sold out.",
    noMatch: (text: string) => `No dish matches “${text}”.`,
  },
  bn: {
    title: (n: number) => (n === 0 ? "এখন রান্নার কিছু নেই" : `${n}টি অর্ডার রান্না বাকি`),
    lanes: { CONFIRMED: "নতুন", PREPARING: "রান্না হচ্ছে", READY: "তৈরি" },
    views: "রান্নাঘরের ভাগ",
    empty: {
      CONFIRMED: "ওয়েটার নিশ্চিত করলে নতুন অর্ডার এখানে আসবে।",
      PREPARING: "এখন কিছু রান্না হচ্ছে না।",
      READY: "ওয়েটারের অপেক্ষায় কোনো খাবার নেই।",
    },
    promised: (n: number) => `${n} মিনিটের মধ্যে`,
    late: (n: number) => `${n} মিনিট দেরি`,
    tableNote: "নোট",
    start: "রান্না শুরু",
    started: (n: number) => `অর্ডার #${n} রান্না হচ্ছে।`,
    ready: "খাবার তৈরি",
    readyDone: (n: number) => `অর্ডার #${n} তৈরি। ওয়েটার এখন দেখতে পাচ্ছেন।`,
    cancel: "বাতিল",
    cancelTitle: (n: number) => `অর্ডার #${n} বাতিল করবেন?`,
    cancelText: "অতিথি এটা বাতিল দেখবেন। পরে আর ফেরানো যাবে না।",
    cancelYes: "অর্ডার বাতিল করুন",
    cancelled: (n: number) => `অর্ডার #${n} বাতিল হয়েছে।`,
    gone: (orders: string) =>
      `তালিকা থেকে সরে গেছে: ${orders}। অন্য কেউ বাতিল করেছেন বা টেবিল বন্ধ করেছেন। আর রান্নার আগে জেনে নিন।`,
    gotIt: "বুঝেছি",
    served: (n: number) => `সম্প্রতি দেওয়া (${n})`,
    stock: "শেষ হওয়া খাবার",
    stockHint: "যে খাবার শেষ, অতিথি সেটা অর্ডার করতে পারবেন না।",
    search: "খাবার খুঁজুন",
    all: "সব খাবার",
    soldOut: "শেষ",
    markOut: "শেষ লিখুন",
    putBack: "আবার চালু",
    outDone: (dish: string) => `${dish} শেষ লেখা হয়েছে।`,
    backDone: (dish: string) => `${dish} আবার মেনুতে আছে।`,
    noDishes: "মেনুতে এখনো কোনো খাবার নেই।",
    noneOut: "কোনো খাবার শেষ হয়নি।",
    noMatch: (text: string) => `“${text}” নামে কোনো খাবার নেই।`,
  },
};

export type KitchenCopy = (typeof KITCHEN_COPY)["en"];

/** Waiters promise 10 to 30 minutes; 15 is what they start from. */
const DEFAULT_PREP_MINUTES = 15;

/** How a ticket stands against the time the waiter promised for it. */
export function ticketTiming(
  order: {
    confirmedAt: string | null;
    createdAt: string;
    estimatedPrepMins: number | null;
  },
  nowMs: number,
) {
  const start = new Date(order.confirmedAt ?? order.createdAt).getTime();
  const waited = Math.max(0, Math.floor((nowMs - start) / 60_000));
  const promised = order.estimatedPrepMins ?? DEFAULT_PREP_MINUTES;
  return { promised, lateBy: Math.max(0, waited - promised) };
}
