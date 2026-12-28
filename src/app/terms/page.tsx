import type { Metadata } from "next";
import { LegalPage } from "@/components/legal-page";
import { formatTaka } from "@/lib/money";
import { GRACE_DAYS, PLANS, TRIAL_DAYS } from "@/lib/plans";

export const metadata: Metadata = {
  title: "Terms",
  description: "The rules for using TableOS in your restaurant.",
};

const basic = formatTaka(PLANS.BASIC.price);
const pro = formatTaka(PLANS.PRO.price);

export default function TermsPage() {
  return (
    <LegalPage
      en={{
        title: "Terms of use",
        updated: "Last changed 28 December 2026",
        intro:
          "These rules are between TableOS and the restaurant that opens an account. By opening one you agree to them.",
        parts: [
          {
            title: "Your account",
            points: [
              "Give a real restaurant name, phone number and address. We check each new restaurant before it opens.",
              "Keep your password and staff PINs private. Turn off a person's access when they leave.",
              "What your staff do in TableOS counts as done by your restaurant.",
            ],
          },
          {
            title: "Plans and payment",
            points: [
              `The trial is free for ${TRIAL_DAYS} days and up to ${PLANS.TRIAL.maxTables} tables.`,
              `Basic costs ${basic} a month for up to ${PLANS.BASIC.maxTables} tables. Pro costs ${pro} a month for up to ${PLANS.PRO.maxTables} tables.`,
              "You pay by bKash or Nagad and send us the transaction ID. The plan starts once we have found the payment. Nothing is taken from you automatically.",
              `When a plan ends, everything works for ${GRACE_DAYS} more days. After that the menu and the staff screens stop until you pay. Your records stay.`,
              "Did you pay by mistake? Contact us with the transaction ID.",
            ],
          },
          {
            title: "Your guests",
            points: [
              "You are responsible for your menu, prices, VAT, allergens, food and service.",
              "Guests pay you directly. TableOS only writes down what your staff confirm, and never holds that money.",
              "Use what guests tell you only to serve them and to answer their feedback.",
            ],
          },
          {
            title: "Fair use and limits",
            points: [
              "Do not upload anything illegal or photos you may not use, and do not try to reach the data of another restaurant.",
              "We can suspend an account that breaks these rules or harms others.",
              "We work to keep TableOS running, but the internet and other companies can fail. Keep a way to take orders on paper.",
              "If these terms change in an important way, we tell owners first.",
            ],
          },
        ],
        contact: "Questions about these terms:",
      }}
      bn={{
        title: "ব্যবহারের শর্ত",
        updated: "শেষ বদল 28 ডিসেম্বর 2026",
        intro:
          "এই নিয়মগুলো TableOS আর যে রেস্টুরেন্ট অ্যাকাউন্ট খোলে, তাদের মধ্যে। অ্যাকাউন্ট খুললে আপনি এগুলো মেনে নিচ্ছেন।",
        parts: [
          {
            title: "আপনার অ্যাকাউন্ট",
            points: [
              "রেস্টুরেন্টের আসল নাম, ফোন নম্বর ও ঠিকানা দিন। চালু হওয়ার আগে প্রতিটি নতুন রেস্টুরেন্ট আমরা দেখি।",
              "পাসওয়ার্ড ও কর্মীদের PIN গোপন রাখুন। কেউ কাজ ছাড়লে তাঁর সাইন ইন বন্ধ করুন।",
              "TableOS-এ আপনার কর্মীরা যা করেন, তা আপনার রেস্টুরেন্টের কাজ বলে ধরা হবে।",
            ],
          },
          {
            title: "প্ল্যান ও পেমেন্ট",
            points: [
              `ট্রায়াল ${TRIAL_DAYS} দিন ফ্রি, সর্বোচ্চ ${PLANS.TRIAL.maxTables}টি টেবিল।`,
              `Basic মাসে ${basic}, সর্বোচ্চ ${PLANS.BASIC.maxTables}টি টেবিল। Pro মাসে ${pro}, সর্বোচ্চ ${PLANS.PRO.maxTables}টি টেবিল।`,
              "বিকাশ বা নগদ অ্যাপে টাকা পাঠিয়ে TxnID দিন। পেমেন্ট মিলিয়ে দেখার পর প্ল্যান চালু হয়। নিজে থেকে কোনো টাকা কাটা হয় না।",
              `প্ল্যান শেষ হলে আরও ${GRACE_DAYS} দিন সব চলে। তারপর টাকা না দেওয়া পর্যন্ত মেনু ও কর্মীদের স্ক্রিন বন্ধ থাকে। আপনার হিসাব থেকে যায়।`,
              "ভুলে টাকা পাঠিয়েছেন? TxnID নিয়ে আমাদের জানান।",
            ],
          },
          {
            title: "আপনার অতিথিরা",
            points: [
              "মেনু, দাম, VAT, অ্যালার্জির তথ্য, খাবার ও সেবার দায়িত্ব আপনার।",
              "অতিথি সরাসরি আপনাকে টাকা দেন। কর্মীরা যা নিশ্চিত করেন TableOS শুধু তা লিখে রাখে, সেই টাকা কখনো নিজের কাছে রাখে না।",
              "অতিথির দেওয়া তথ্য শুধু তাঁদের সেবা ও মতামতের উত্তর দিতে ব্যবহার করুন।",
            ],
          },
          {
            title: "ঠিকভাবে ব্যবহার ও সীমা",
            points: [
              "বেআইনি কিছু বা অনুমতি নেই এমন ছবি দেবেন না, আর অন্য রেস্টুরেন্টের তথ্য দেখার চেষ্টা করবেন না।",
              "কেউ নিয়ম ভাঙলে বা অন্যের ক্ষতি করলে আমরা তার অ্যাকাউন্ট বন্ধ রাখতে পারি।",
              "TableOS চালু রাখতে আমরা চেষ্টা করি, তবে ইন্টারনেট বা অন্য কোম্পানির সেবা বন্ধ হতে পারে। কাগজে অর্ডার নেওয়ার ব্যবস্থাও রাখুন।",
              "শর্তে বড় কোনো বদল হলে মালিকদের আগে জানাব।",
            ],
          },
        ],
        contact: "শর্ত নিয়ে প্রশ্ন থাকলে:",
      }}
    />
  );
}
