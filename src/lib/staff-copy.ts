export type StaffLang = "en" | "bn";

const plural = (n: number, one: string, many: string) =>
  `${n} ${n === 1 ? one : many}`;

/** Words shared by the waiter and kitchen screens. */
export const STAFF_COPY = {
  en: {
    otherLang: "বাংলা",
    menu: "Settings and account",
    close: "Close",
    cancel: "Go back",
    language: "Language",
    theme: "Light or dark",
    soundOn: "Alert sound is on",
    soundOff: "Alert sound is off",
    waiterScreen: "Waiter screen",
    kitchenScreen: "Kitchen screen",
    adminScreen: "Admin",
    signOut: "Sign out",
    signingOut: "Signing out",
    signOutFailed: "No connection. Try again",
    roles: {
      OWNER: "Owner",
      MANAGER: "Manager",
      WAITER: "Waiter",
      KITCHEN: "Kitchen",
    },
    offline: "No connection. New work will not show until it is back.",
    retry: "Try again",
    signedOut: "You are signed out, so this list has stopped updating.",
    signIn: "Sign in again",
    dismiss: "Dismiss",
    networkFailed: "No connection, so nothing was changed. Try again.",
    changed: "Someone already changed this. The list is up to date now.",
    notAllowed: "Your account cannot do this. Ask a manager.",
    failed: "That did not work. Try again.",
    order: "Order",
    dishes: (n: number) => plural(n, "dish", "dishes"),
    status: {
      PENDING_CONFIRMATION: "Not confirmed yet",
      CONFIRMED: "Sent to the kitchen",
      PREPARING: "Cooking",
      READY: "Ready to serve",
      SERVED: "Served",
      CANCELLED: "Cancelled",
    } as Record<string, string>,
    now: "Just now",
    minutes: (n: number) => `${n} min`,
    hours: (h: number, m: number) => `${h} h ${m} min`,
  },
  bn: {
    otherLang: "English",
    menu: "সেটিংস ও অ্যাকাউন্ট",
    close: "বন্ধ করুন",
    cancel: "ফিরে যান",
    language: "ভাষা",
    theme: "লাইট বা ডার্ক",
    soundOn: "অ্যালার্টের শব্দ চালু",
    soundOff: "অ্যালার্টের শব্দ বন্ধ",
    waiterScreen: "ওয়েটার স্ক্রিন",
    kitchenScreen: "রান্নাঘরের স্ক্রিন",
    adminScreen: "অ্যাডমিন",
    signOut: "সাইন আউট",
    signingOut: "সাইন আউট হচ্ছে",
    signOutFailed: "সংযোগ নেই। আবার চেষ্টা করুন",
    roles: {
      OWNER: "মালিক",
      MANAGER: "ম্যানেজার",
      WAITER: "ওয়েটার",
      KITCHEN: "রান্নাঘর",
    },
    offline: "ইন্টারনেট সংযোগ নেই। সংযোগ না ফেরা পর্যন্ত নতুন কাজ দেখা যাবে না।",
    retry: "আবার চেষ্টা করুন",
    signedOut: "আপনি সাইন আউট হয়ে গেছেন, তাই তালিকা আর আপডেট হচ্ছে না।",
    signIn: "আবার সাইন ইন করুন",
    dismiss: "সরান",
    networkFailed: "ইন্টারনেট সংযোগ নেই, তাই কিছু বদলায়নি। আবার চেষ্টা করুন।",
    changed: "অন্য কেউ এটা আগেই বদলেছেন। তালিকা এখন আপডেট করা আছে।",
    notAllowed: "আপনার অ্যাকাউন্ট দিয়ে এটা করা যাবে না। ম্যানেজারকে বলুন।",
    failed: "কাজটা হয়নি। আবার চেষ্টা করুন।",
    order: "অর্ডার",
    dishes: (n: number) => `${n}টি খাবার`,
    status: {
      PENDING_CONFIRMATION: "এখনো নিশ্চিত হয়নি",
      CONFIRMED: "রান্নাঘরে গেছে",
      PREPARING: "রান্না হচ্ছে",
      READY: "তৈরি, দিতে হবে",
      SERVED: "দেওয়া হয়েছে",
      CANCELLED: "বাতিল",
    } as Record<string, string>,
    now: "এইমাত্র",
    minutes: (n: number) => `${n} মিনিট`,
    hours: (h: number, m: number) => `${h} ঘণ্টা ${m} মিনিট`,
  },
};

export type StaffCopy = (typeof STAFF_COPY)["en"];

/** How long something has waited. */
export function waitedFor(iso: string, nowMs: number, t: StaffCopy): string {
  const minutes = Math.floor((nowMs - new Date(iso).getTime()) / 60_000);
  if (minutes < 1) return t.now;
  if (minutes < 60) return t.minutes(minutes);
  return t.hours(Math.floor(minutes / 60), minutes % 60);
}

/** What a failed staff request means for the person who tapped the button. */
export function staffError(status: number, t: StaffCopy): string {
  if (status === 401) return t.signedOut;
  if (status === 403) return t.notAllowed;
  if (status === 404 || status === 409) return t.changed;
  return t.failed;
}
