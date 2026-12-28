import type { Metadata } from "next";
import { LegalPage } from "@/components/legal-page";

export const metadata: Metadata = {
  title: "Privacy",
  description: "What TableOS keeps about guests, staff and restaurant owners.",
};

export default function PrivacyPage() {
  return (
    <LegalPage
      en={{
        title: "Privacy",
        updated: "Last changed 28 December 2026",
        intro:
          "TableOS is the software a restaurant uses for its QR menu, orders and bills. This page says what it keeps about you and who can see it.",
        parts: [
          {
            title: "If you are a guest at a table",
            points: [
              "You need no account. We keep your orders, notes, waiter calls and payment requests with the table you sat at.",
              "If you pay with bKash or Nagad, we keep the transaction ID you type. We never ask for your PIN, OTP or card number.",
              "If you leave a review, we keep your rating and comment. Your name and phone number are optional.",
              "The restaurant you visit can see all of this. Other restaurants cannot.",
            ],
          },
          {
            title: "If you own a restaurant or work in one",
            points: [
              "For owners we keep name, email, phone, restaurant address and the details of plan payments. The password is stored only in a scrambled form that cannot be read back.",
              "For staff we keep name, job, linked phones and who confirmed which order or payment. The owner can see the PINs of the staff, and a manager can see those of waiters and the kitchen.",
              "TableOS support can open a restaurant account to help with a problem. Each time is written down.",
            ],
          },
          {
            title: "On your phone or computer",
            points: [
              "One cookie keeps staff and owners signed in, and another remembers a linked staff phone. Guests get neither.",
              "Your browser remembers your cart, language and light or dark mode.",
              "There are no ads and no trackers. Some restaurants use dish photos from other websites, and your browser then loads those photos from there.",
            ],
          },
          {
            title: "Where it is kept, and for how long",
            points: [
              "Everything is in a database that Supabase runs for us. We do not sell it or give it to advertisers.",
              "We keep a restaurant's records while it has an account, because the owner needs the sales history.",
              "You can ask to see, correct or delete what is about you. Guests can ask the restaurant or us.",
            ],
          },
        ],
        contact: "Questions about your information:",
      }}
      bn={{
        title: "গোপনীয়তা",
        updated: "শেষ বদল 28 ডিসেম্বর 2026",
        intro:
          "রেস্টুরেন্টের QR মেনু, অর্ডার ও বিলের সফটওয়্যার হলো TableOS। আপনার কোন তথ্য এখানে থাকে আর কে তা দেখতে পারে, এই পাতায় তা লেখা আছে।",
        parts: [
          {
            title: "আপনি অতিথি হলে",
            points: [
              "কোনো অ্যাকাউন্ট লাগে না। আপনার অর্ডার, নোট, ওয়েটার ডাকা ও পেমেন্টের অনুরোধ আপনার টেবিলের সঙ্গে রাখা হয়।",
              "বিকাশ বা নগদ অ্যাপে টাকা দিলে আপনার লেখা TxnID রাখা হয়। আমরা কখনো আপনার PIN, OTP বা কার্ড নম্বর চাই না।",
              "রিভিউ দিলে আপনার রেটিং ও মন্তব্য রাখা হয়। নাম ও ফোন নম্বর দেওয়া ঐচ্ছিক।",
              "আপনি যে রেস্টুরেন্টে গেছেন, শুধু তারাই এসব দেখতে পারে। অন্য রেস্টুরেন্ট পারে না।",
            ],
          },
          {
            title: "আপনি রেস্টুরেন্টের মালিক বা কর্মী হলে",
            points: [
              "মালিকের নাম, ইমেইল, ফোন, রেস্টুরেন্টের ঠিকানা ও প্ল্যানের পেমেন্টের তথ্য রাখা হয়। পাসওয়ার্ড এমনভাবে রাখা হয় যে কেউ তা পড়তে পারে না।",
              "কর্মীর নাম, কাজ, যুক্ত করা ফোন আর কে কোন অর্ডার বা পেমেন্ট নিশ্চিত করেছেন, তা রাখা হয়। মালিক কর্মীদের PIN দেখতে পারেন, আর ম্যানেজার দেখতে পারেন ওয়েটার ও রান্নাঘরের PIN।",
              "সমস্যা ঠিক করতে TableOS সাপোর্ট কোনো রেস্টুরেন্টের অ্যাকাউন্ট খুলতে পারে। প্রতিবার তা লিখে রাখা হয়।",
            ],
          },
          {
            title: "আপনার ফোন বা কম্পিউটারে",
            points: [
              "একটি কুকি মালিক ও কর্মীদের সাইন ইন রাখে, আরেকটি কর্মীর যুক্ত করা ফোন মনে রাখে। অতিথিদের ফোনে এগুলোর কোনোটি থাকে না।",
              "আপনার কার্ট, ভাষা আর হালকা বা গাঢ় রং আপনার ব্রাউজারেই মনে রাখা হয়।",
              "কোনো বিজ্ঞাপন বা ট্র্যাকার নেই। কিছু রেস্টুরেন্ট অন্য ওয়েবসাইটের ছবি ব্যবহার করে, তখন ছবিটি সেখান থেকেই আসে।",
            ],
          },
          {
            title: "কোথায় ও কত দিন থাকে",
            points: [
              "সব তথ্য Supabase-এর চালানো ডেটাবেসে থাকে। আমরা তা বিক্রি করি না, বিজ্ঞাপনদাতাকেও দিই না।",
              "মালিকের বিক্রির পুরোনো হিসাব লাগে, তাই অ্যাকাউন্ট যত দিন থাকে তথ্যও তত দিন থাকে।",
              "আপনার নিজের তথ্য দেখতে, ঠিক করতে বা মুছতে বলতে পারেন। অতিথিরা রেস্টুরেন্টকে বা আমাদের জানাতে পারেন।",
            ],
          },
        ],
        contact: "আপনার তথ্য নিয়ে প্রশ্ন থাকলে:",
      }}
    />
  );
}
