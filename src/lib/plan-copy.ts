import { PLANS, type PlanId, TRIAL_DAYS } from "@/lib/plans";
import type { StaffLang } from "@/lib/staff-copy";

/** Words about the TableOS plan and its payments. */
export const PLAN_COPY = {
  en: {
    names: { TRIAL: "Trial", BASIC: "Basic", PRO: "Pro" } as Record<PlanId, string>,
    limit: (plan: PlanId) =>
      plan === "PRO"
        ? `${PLANS.BASIC.maxTables + 1} tables and more`
        : `Up to ${PLANS[plan].maxTables} tables`,
    price: (plan: PlanId, taka: string) =>
      plan === "TRIAL" ? `Free for ${TRIAL_DAYS} days` : `${taka} a month`,
    fits: "Fits your tables",
    methods: { BKASH: "bKash", NAGAD: "Nagad" } as Record<string, string>,
    title: "Plan and payment",
    now: (plan: string, tables: number) => `${plan}, up to ${tables} tables`,
    using: (n: number) => `${n} ${n === 1 ? "table" : "tables"} added so far`,
    ends: (day: string) => `Paid until ${day}`,
    trialEnds: (day: string) => `Free until ${day}`,
    noEnd: "This plan has no end date. Contact TableOS to change it.",
    ownerOnly: "Only the owner can send a payment.",
    soon: (plan: string, days: number) =>
      days === 1
        ? `Your ${plan} plan ends within a day.`
        : `Your ${plan} plan ends in ${days} days.`,
    ended: (plan: string, stop: string) =>
      `Your ${plan} plan has ended. Everything keeps working until ${stop}, then the menu closes for guests.`,
    checkingShort: "TableOS is checking your payment.",
    pay: "Pay for a month",
    payTitle: "Send a payment",
    startPaid: "Start with a paid plan",
    startPaidNote: `You can also wait for approval and use TableOS free for ${TRIAL_DAYS} days first.`,
    choose: "Plan for the next month",
    tooSmall: (tables: number) => `You have ${tables} tables, so Basic is too small.`,
    method: "Paid with",
    send: (taka: string) => `Send ${taka} with Send Money, then write the details here.`,
    to: (method: string) => `${method} number`,
    askNumber: (method: string) => `Call TableOS for the ${method} number:`,
    trx: "Transaction ID (TrxID)",
    trxHint: "It is in the message you get after sending.",
    sender: "Number you sent from",
    submit: "Send payment details",
    sending: "Sending",
    waiting: "We are checking your payment",
    waitingText: "Your plan starts as soon as TableOS finds it. You do not need to pay again.",
    fix: "Correct the details",
    cancel: "Cancel",
    notFound: (trx: string) =>
      `TableOS could not find the payment with TrxID ${trx}. Check the ID and send it again.`,
    history: "Payments",
    until: (day: string) => `until ${day}`,
    states: { PENDING: "Being checked", CONFIRMED: "Received", REJECTED: "Not found" } as Record<string, string>,
    error: {
      trx: "Write the ID exactly as in the message: 6 to 20 letters and numbers.",
      sender: "Write the 11-digit number, for example 01712345678.",
      used: "This TrxID was already used. Check the ID in your message.",
      blocked: "This account cannot send a payment right now. Contact TableOS.",
    },
    overTitle: "Your plan has ended",
    over: (name: string) =>
      `Guests cannot open the menu of ${name}, and staff cannot sign in. Your menu, tables and sales are saved, and everything opens again after a payment.`,
    overStaff: (name: string) =>
      `The TableOS plan of ${name} has ended. Ask the owner to renew it. Nothing is deleted.`,
    step: (n: number) => `Step ${n} of 3`,
    steps: ["The restaurant", "You", "The plan"],
    tables: "How many tables do you have?",
    tablesHint: "We mark the plan that fits. You can change it later.",
    choosePlan: "Choose a plan",
    trialNote: "Nothing to pay now. The days start when we approve your restaurant.",
    paidNote: "You see how to pay on the next page. The month starts when we receive it.",
    next: "Next",
    back: "Back",
  },
  bn: {
    names: { TRIAL: "ট্রায়াল", BASIC: "বেসিক", PRO: "প্রো" } as Record<PlanId, string>,
    limit: (plan: PlanId) =>
      plan === "PRO"
        ? `${PLANS.BASIC.maxTables + 1}টি বা তার বেশি টেবিল`
        : `সর্বোচ্চ ${PLANS[plan].maxTables}টি টেবিল`,
    price: (plan: PlanId, taka: string) =>
      plan === "TRIAL" ? `${TRIAL_DAYS} দিন ফ্রি` : `মাসে ${taka}`,
    fits: "আপনার টেবিলের জন্য ঠিক",
    methods: { BKASH: "বিকাশ", NAGAD: "নগদ" } as Record<string, string>,
    title: "প্ল্যান ও পেমেন্ট",
    now: (plan: string, tables: number) => `${plan}, সর্বোচ্চ ${tables}টি টেবিল`,
    using: (n: number) => `এ পর্যন্ত ${n}টি টেবিল যোগ হয়েছে`,
    ends: (day: string) => `${day} পর্যন্ত টাকা দেওয়া আছে`,
    trialEnds: (day: string) => `${day} পর্যন্ত ফ্রি`,
    noEnd: "এই প্ল্যানের কোনো শেষ তারিখ নেই। বদলাতে TableOS-এর সঙ্গে যোগাযোগ করুন।",
    ownerOnly: "শুধু মালিক পেমেন্ট পাঠাতে পারেন।",
    soon: (plan: string, days: number) =>
      days === 1
        ? `আপনার ${plan} প্ল্যান এক দিনের মধ্যে শেষ হবে।`
        : `আপনার ${plan} প্ল্যান ${days} দিন পর শেষ হবে।`,
    ended: (plan: string, stop: string) =>
      `আপনার ${plan} প্ল্যান শেষ হয়েছে। ${stop} পর্যন্ত সব চলবে, তারপর অতিথিদের জন্য মেনু বন্ধ হয়ে যাবে।`,
    checkingShort: "TableOS আপনার পেমেন্ট মিলিয়ে দেখছে।",
    pay: "এক মাসের টাকা দিন",
    payTitle: "পেমেন্ট পাঠান",
    startPaid: "টাকা দিয়ে শুরু করুন",
    startPaidNote: `চাইলে অনুমোদনের পর আগে ${TRIAL_DAYS} দিন ফ্রি ব্যবহার করতে পারেন।`,
    choose: "পরের মাসের প্ল্যান",
    tooSmall: (tables: number) => `আপনার ${tables}টি টেবিল আছে, তাই বেসিকে হবে না।`,
    method: "যেভাবে দিয়েছেন",
    send: (taka: string) => `Send Money করে ${taka} পাঠান, তারপর তথ্যগুলো এখানে লিখুন।`,
    to: (method: string) => `${method} নম্বর`,
    askNumber: (method: string) => `${method} নম্বরের জন্য TableOS-কে ফোন করুন:`,
    trx: "ট্রানজেকশন আইডি (TrxID)",
    trxHint: "টাকা পাঠানোর পর যে মেসেজ আসে, সেখানে আছে।",
    sender: "যে নম্বর থেকে পাঠিয়েছেন",
    submit: "পেমেন্টের তথ্য পাঠান",
    sending: "পাঠানো হচ্ছে",
    waiting: "আপনার পেমেন্ট মিলিয়ে দেখা হচ্ছে",
    waitingText: "TableOS টাকা পেলেই প্ল্যান চালু হবে। আবার টাকা দিতে হবে না।",
    fix: "তথ্য ঠিক করুন",
    cancel: "বাতিল",
    notFound: (trx: string) =>
      `TrxID ${trx} দিয়ে কোনো পেমেন্ট পাওয়া যায়নি। আইডি মিলিয়ে আবার পাঠান।`,
    history: "আগের পেমেন্ট",
    until: (day: string) => `${day} পর্যন্ত`,
    states: { PENDING: "মিলিয়ে দেখা হচ্ছে", CONFIRMED: "পাওয়া গেছে", REJECTED: "পাওয়া যায়নি" } as Record<string, string>,
    error: {
      trx: "মেসেজে যেমন আছে ঠিক তেমন লিখুন: 6 থেকে 20টি ইংরেজি অক্ষর ও সংখ্যা।",
      sender: "11 সংখ্যার নম্বর লিখুন, যেমন 01712345678।",
      used: "এই TrxID আগেই ব্যবহার হয়েছে। মেসেজের আইডি মিলিয়ে দেখুন।",
      blocked: "এই অ্যাকাউন্ট থেকে এখন পেমেন্ট পাঠানো যাচ্ছে না। TableOS-এর সঙ্গে যোগাযোগ করুন।",
    },
    overTitle: "আপনার প্ল্যান শেষ হয়েছে",
    over: (name: string) =>
      `অতিথিরা ${name}-এর মেনু খুলতে পারছেন না, কর্মীরাও ঢুকতে পারছেন না। মেনু, টেবিল ও বিক্রির হিসাব সেভ আছে, টাকা দিলে সব আবার চালু হবে।`,
    overStaff: (name: string) =>
      `${name}-এর TableOS প্ল্যান শেষ হয়েছে। মালিককে নবায়ন করতে বলুন। কিছুই মুছে যায়নি।`,
    step: (n: number) => `3 ধাপের ${n} নম্বর`,
    steps: ["রেস্টুরেন্ট", "আপনি", "প্ল্যান"],
    tables: "আপনার কয়টি টেবিল?",
    tablesHint: "কোন প্ল্যান ঠিক হবে, আমরা দেখিয়ে দেব। পরে বদলানো যাবে।",
    choosePlan: "প্ল্যান বাছাই করুন",
    trialNote: "এখন কোনো টাকা লাগবে না। অনুমোদনের দিন থেকে হিসাব শুরু হবে।",
    paidNote: "টাকা দেওয়ার নিয়ম পরের পাতায় পাবেন। টাকা পেলে মাস শুরু হবে।",
    next: "পরের ধাপ",
    back: "আগের ধাপ",
  },
};

export type PlanCopy = (typeof PLAN_COPY)["en"];

/** A day with the year, in Bangladesh time so server and browser agree. */
export function formatDay(iso: string, lang: StaffLang): string {
  return new Date(iso).toLocaleDateString(
    lang === "bn" ? "bn-BD-u-nu-latn" : "en-GB",
    { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Dhaka" },
  );
}

/** The last minute of a day in Bangladesh, from and to a date input. */
export const dayToEnd = (day: string) =>
  new Date(`${day}T23:59:59+06:00`).toISOString();
export const endToDay = (iso: string | null) =>
  iso
    ? new Date(iso).toLocaleDateString("en-CA", { timeZone: "Asia/Dhaka" })
    : "";
