import "@fontsource-variable/fraunces";
import "@fontsource-variable/jetbrains-mono";
import type { Metadata } from "next";
import { DM_Sans, Noto_Sans_Bengali } from "next/font/google";
import { AmbientBackground } from "@/components/ambient-background";
import "./globals.css";

const dmSans = DM_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-dm-sans",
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

const THEME_INIT_SCRIPT = `(function(){try{var t=localStorage.getItem('tableos-theme');if(t==='dark'){document.documentElement.classList.add('dark');}}catch(e){}})();`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      suppressHydrationWarning
      className={`${dmSans.variable} ${notoSansBengali.variable}`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="relative min-h-screen bg-[var(--bg-warm)] font-sans text-[var(--text-primary)] antialiased">
        <AmbientBackground />
        <div className="relative z-10">{children}</div>
      </body>
    </html>
  );
}
