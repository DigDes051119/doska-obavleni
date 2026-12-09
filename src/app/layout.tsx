import type { Metadata, Viewport } from "next";
import { Inter_Tight } from "next/font/google";
import "./globals.css";

const interTight = Inter_Tight({
  subsets: ["latin", "cyrillic"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-inter-tight",
});

export const metadata: Metadata = {
  title: {
    default: "Kido — Доска объявлений и услуги для родителей",
    template: "%s | Kido",
  },
  description:
    "Kido — мобильная доска объявлений и проверенных услуг для родителей: детская одежда, коляски, подгузники, игрушки, отдам даром, педиатры и няни.",
  applicationName: "Kido",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Kido",
  },
  keywords: [
    "Kido",
    "детские товары",
    "доска объявлений для родителей",
    "коляски",
    "детская одежда",
    "отдам даром",
    "услуги для детей",
    "педиатр",
    "няня",
  ],
  openGraph: {
    type: "website",
    locale: "ru_RU",
    url: "https://doska-obavleni.312agent007.workers.dev",
    siteName: "Kido",
    title: "Kido — Доска объявлений и услуги для родителей",
    description:
      "Покупайте, продавайте и отдавайте даром детские вещи, находите проверенных педиатров, нянь и детские услуги в Kido.",
  },
  twitter: {
    card: "summary_large_image",
    title: "Kido — Доска объявлений и услуги для родителей",
    description:
      "Мобильная доска объявлений и услуг для родителей: детские товары, отдам даром, педиатры и няни.",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  themeColor: "#e9f0fb",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ru" className={interTight.variable}>
      <body className="font-[family-name:var(--font-inter-tight)] antialiased bg-[#e9f0fb] text-[#323232] min-h-dvh flex justify-center">
        {/* Mobile-only shell (393px iPhone viewport) */}
        <div className="relative w-full max-w-[393px] min-h-dvh bg-[#e9f0fb] overflow-x-hidden">
          {children}
        </div>
      </body>
    </html>
  );
}
