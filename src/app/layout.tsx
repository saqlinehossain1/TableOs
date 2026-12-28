import type { Metadata } from "next";
import { Hind_Siliguri, Tiro_Bangla } from "next/font/google";
import { siteUrl } from "@/lib/site-url";
import "./globals.css";
import "./app-ui.css";
import "./auth.css";
import "./guest.css";

// Both families cover Latin, Bangla and the ৳ sign.
const tiroBangla = Tiro_Bangla({
  subsets: ["latin", "bengali"],
  weight: "400",
  variable: "--font-tiro",
  display: "swap",
});

const hindSiliguri = Hind_Siliguri({
  subsets: ["latin", "bengali"],
  weight: ["400", "500", "600"],
  variable: "--font-hind",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: siteUrl(),
  openGraph: { type: "website", siteName: "TableOS" },
  twitter: { card: "summary_large_image" },
  title: {
    default: "TableOS: Digital Restaurant Menu & Table Operating System",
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
      className={`${tiroBangla.variable} ${hindSiliguri.variable}`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="relative min-h-screen bg-[var(--bg-warm)] font-sans text-[var(--text-primary)] antialiased">
        {children}
      </body>
    </html>
  );
}
