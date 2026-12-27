import type { Metadata, Viewport } from "next";
import { Inter_Tight } from "next/font/google";
import { SITE_NAME, SITE_URL, safeJsonLd } from "@/lib/seo";
import { VisitTracker } from "@/components/analytics/VisitTracker";
import { CookieBanner } from "@/components/legal/CookieBanner";
import { PushRegistrar } from "@/components/funnel/PushRegistrar";
import { FunnelPopup } from "@/components/funnel/FunnelPopup";
import "./globals.css";

const interTight = Inter_Tight({
  subsets: ["latin", "cyrillic"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-inter-tight",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Kido Desk — Детские товары, услуги, няни и карта воздуха в Бишкеке",
    template: "%s | Kido Desk",
  },
  description:
    "Kido Desk — мобильная доска детских объявлений и услуг в Бишкеке: коляски, детская одежда, подгузники, отдам даром, проверенные педиатры, няни и карта чистого воздуха.",
  applicationName: SITE_NAME,
  alternates: {
    canonical: "/",
  },
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: SITE_NAME,
  },
  keywords: [
    "Kido Desk",
    "доска объявлений Бишкек",
    "детские товары Бишкек",
    "детская одежда Бишкек",
    "купить коляску Бишкек",
    "отдам даром Бишкек дети",
    "няня Бишкек",
    "педиатр Бишкек",
    "детский массаж Бишкек",
    "карта воздуха Бишкек",
    "парки Бишкек с коляской",
  ],
  openGraph: {
    type: "website",
    locale: "ru_RU",
    url: SITE_URL,
    siteName: SITE_NAME,
    title: "Kido Desk — Детские товары, услуги, няни и карта воздуха в Бишкеке",
    description:
      "Покупайте, продавайте и отдавайте даром детские вещи в Бишкеке, находите педиатров и нянь и проверяйте чистоту воздуха перед прогулкой.",
    images: [
      {
        url: "/og-image.png",
        width: 1200,
        height: 630,
        alt: "Kido Desk — Доска детских объявлений, услуг и карта воздуха Бишкека",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Kido Desk — Детские товары, услуги и карта воздуха в Бишкеке",
    description:
      "Мобильная доска детских объявлений, проверенных услуг и карта чистого воздуха Бишкека.",
    images: ["/og-image.png"],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  themeColor: "#e9f0fb",
};

const GLOBAL_JSON_LD = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": `${SITE_URL}/#organization`,
      name: SITE_NAME,
      url: SITE_URL,
      logo: `${SITE_URL}/favicon.png`,
      areaServed: "Бишкек, Кыргызстан",
    },
    {
      "@type": "WebSite",
      "@id": `${SITE_URL}/#website`,
      url: SITE_URL,
      name: SITE_NAME,
      inLanguage: "ru-KG",
      publisher: { "@id": `${SITE_URL}/#organization` },
    },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ru" className={interTight.variable}>
      <body className="font-[family-name:var(--font-inter-tight)] antialiased bg-[#e9f0fb] text-[#323232] min-h-dvh flex justify-center">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: safeJsonLd(GLOBAL_JSON_LD) }}
        />
        {/* Adaptive shell: mobile-first up to 430px, capped at 1920px on wide screens */}
        <div className="relative w-full max-w-[430px] md:max-w-[1920px] min-h-dvh bg-[#e9f0fb] overflow-x-clip">
          {children}
        </div>
        <VisitTracker />
        <CookieBanner />
        <PushRegistrar />
        <FunnelPopup />
      </body>
    </html>
  );
}
