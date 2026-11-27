import "@fontsource-variable/jetbrains-mono";
import type { Metadata } from "next";
import { DM_Sans, Instrument_Serif, Noto_Sans_Bengali } from "next/font/google";
import { AmbientBackground } from "@/components/ambient-background";
import "./globals.css";

const dmSans = DM_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-dm-sans",
  display: "swap",
});

const instrumentSerif = Instrument_Serif({
  subsets: ["latin"],
  weight: ["400"],
  style: ["normal", "italic"],
  variable: "--font-instrument-serif",
  display: "swap",
});

const notoSansBengali = Noto_Sans_Bengali({
  subsets: ["bengali"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-noto-bengali",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "TableOS — Digital Restaurant Menu & Table Operating System",
    template: "%s · TableOS",
  },
  description:
    "Minimalist QR table menu, waiter confirmation, live kitchen display, and 2D floor planner SaaS for modern restaurants.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${dmSans.variable} ${instrumentSerif.variable} ${notoSansBengali.variable}`}
    >
      <body className="relative min-h-screen bg-[#FAF8F5] font-sans text-zinc-900 antialiased">
        <AmbientBackground />
        <div className="relative z-10">{children}</div>
      </body>
    </html>
  );
}
