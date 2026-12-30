import type { Metadata, Viewport } from "next";
import { Inter_Tight } from "next/font/google";
import { SITE_NAME, SITE_URL, safeJsonLd } from "@/lib/seo";
import { VisitTracker } from "@/components/analytics/VisitTracker";
import { CookieBanner } from "@/components/legal/CookieBanner";
import { PushRegistrar } from "@/components/funnel/PushRegistrar";
import { FunnelPopup } from "@/components/funnel/FunnelPopup";
import { MotionProvider } from "@/components/providers/MotionProvider";
import "./globals.css";

const interTight = Inter_Tight({
  subsets: ["latin", "cyrillic"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-inter-tight",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Детские вещи Бишкек — Kido Desk | Детская одежда, коляски, игрушки и услуги",
    template: "%s | Kido Desk",
  },
  description:
    "Детские вещи в Бишкеке на Kido Desk: купить, продать или отдать даром детскую одежду б/у и новую, коляски, игрушки, подгузники, а также педиатры, няни, детский массаж и карта чистого воздуха.",
  applicationName: SITE_NAME,
  alternates: {
    canonical: "/",
    languages: {
      "ru-KG": SITE_URL,
      ru: SITE_URL,
      "x-default": SITE_URL,
    },
  },
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: SITE_NAME,
  },
  keywords: [
    "детские вещи",
    "детские вещи Бишкек",
    "детские вещи б/у Бишкек",
    "купить детские вещи Бишкек",
    "вещи для новорожденных Бишкек",
    "детские игрушки Бишкек",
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
    title: "Детские вещи Бишкек — Kido Desk | Одежда, коляски, игрушки и услуги",
    description:
      "Покупайте, продавайте и отдавайте даром детские вещи в Бишкеке, находите педиатров и нянь и проверяйте чистоту воздуха перед прогулкой.",
    images: [
      {
        url: "/og-image.png",
        width: 1200,
        height: 630,
        alt: "Kido Desk — Детские вещи, объявления, услуги и карта воздуха Бишкека",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Детские вещи Бишкек — Kido Desk | Одежда, коляски, игрушки и услуги",
    description:
      "Доска детских объявлений, одежды, колясок, проверенных услуг и карта чистого воздуха Бишкека.",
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
      address: {
        "@type": "PostalAddress",
        addressLocality: "Бишкек",
        addressCountry: "KG",
      },
    },
    {
      "@type": "WebSite",
      "@id": `${SITE_URL}/#website`,
      url: SITE_URL,
      name: SITE_NAME,
      inLanguage: "ru-KG",
      publisher: { "@id": `${SITE_URL}/#organization` },
      potentialAction: {
        "@type": "SearchAction",
        target: `${SITE_URL}/?q={search_term_string}`,
        "query-input": "required name=search_term_string",
      },
    },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ru" className={interTight.variable} suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=localStorage.getItem('kido_theme_v1');if(t==='dark'){document.documentElement.classList.add('dark');document.documentElement.style.colorScheme='dark';var m=document.querySelector('meta[name="theme-color"]');if(m)m.setAttribute('content','#0b111b');}}catch(e){}})();`,
          }}
        />
      </head>
      <body className="font-[family-name:var(--font-inter-tight)] antialiased bg-[#e9f0fb] text-[#323232] min-h-dvh flex justify-center">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: safeJsonLd(GLOBAL_JSON_LD) }}
        />
        {/* Adaptive shell: mobile-first up to 430px, capped at 1920px on wide screens */}
        <div className="relative w-full max-w-[430px] md:max-w-[1920px] min-h-dvh bg-[#e9f0fb] overflow-x-clip">
          <MotionProvider>{children}</MotionProvider>
        </div>
        <VisitTracker />
        <CookieBanner />
        <PushRegistrar />
        <FunnelPopup />
      </body>
    </html>
  );
}
