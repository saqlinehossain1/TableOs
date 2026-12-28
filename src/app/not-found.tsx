import type { Metadata } from "next";
import Link from "next/link";
import { PlainPage } from "@/components/plain-page";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <PlainPage
      title="There is no page here"
      text="At a restaurant? Scan the QR code on your table again."
      titleBn="এখানে কোনো পাতা নেই"
      textBn="রেস্টুরেন্টে আছেন? টেবিলের QR কোডটি আবার স্ক্যান করুন।"
    >
      <Link href="/" className="ui-button">
        TableOS home, <span lang="bn">প্রথম পাতা</span>
      </Link>
    </PlainPage>
  );
}
