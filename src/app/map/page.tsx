import type { Metadata } from "next";
import Link from "next/link";
import { AppShell } from "@/components/AppShell";
import { SEO_CATEGORIES, SITE_NAME, SITE_URL, safeJsonLd } from "@/lib/seo";

export const metadata: Metadata = {
  title: "Карта чистого воздуха, смога, парков и детских площадок Бишкека",
  description:
    "Онлайн-карта качества воздуха (AQI) по районам Бишкека, лучшие парки с ровными дорожками для прогулок с коляской, детские площадки и комнаты матери и ребёнка.",
  alternates: {
    canonical: "/map",
  },
  keywords: [
    "карта воздуха Бишкек",
    "смог Бишкек онлайн",
    "AQI Бишкек",
    "парки для колясок Бишкек",
    "детские площадки Бишкек",
    "где гулять с ребенком Бишкек",
  ],
  openGraph: {
    type: "website",
    url: `${SITE_URL}/map`,
    siteName: SITE_NAME,
    title:
      "Карта чистого воздуха, парков и детских площадок Бишкека | Kido Desk",
    description:
      "Проверяйте AQI в районах Бишкека и находите парки с ровными дорожками, площадки и пеленальные комнаты перед прогулкой с ребёнком.",
    images: [
      {
        url: "/og-image.png",
        width: 1200,
        height: 630,
        alt: "Карта чистого воздуха и парков Бишкека — Kido Desk",
      },
    ],
  },
};

const FEATURED_ZONES = [
  "Парк Ынтымак",
  "Парк им. Ататюрка",
  "Ботанический сад",
  "Южные ворота",
  "Дубовый парк",
  "Карагачёвая роща",
];

export default function MapSeoPage() {
  const pageUrl = `${SITE_URL}/map`;
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        name: "Карта чистого воздуха, смога, парков и детских площадок Бишкека",
        description: metadata.description,
        url: pageUrl,
        inLanguage: "ru-KG",
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          {
            "@type": "ListItem",
            position: 1,
            name: "Главная",
            item: SITE_URL,
          },
          {
            "@type": "ListItem",
            position: 2,
            name: "Карта воздуха и парков Бишкека",
            item: pageUrl,
          },
        ],
      },
      {
        "@type": "ItemList",
        name: "Парки и зелёные зоны Бишкека для прогулок с детьми",
        itemListElement: FEATURED_ZONES.map((name, idx) => ({
          "@type": "ListItem",
          position: idx + 1,
          name,
        })),
      },
    ],
  };

  const mapFooter = (
    <section className="px-[19px] py-[24px] pb-[110px] space-y-[10px] bg-[#e9f0fb]">
      <h1 className="text-[18px] font-semibold text-[#323232] leading-[1.25]">
        Карта чистого воздуха, парков и детских площадок Бишкека
      </h1>
      <p className="text-[13px] leading-[1.45] text-[#5e6a7d]">
        Отслеживайте уровень загрязнения воздуха (AQI) по районам Бишкека —
        Южные ворота, Асанбай, Джал, Центр и Аламедин — чтобы выбирать
        безопасное время и место для прогулок с коляской и детьми. На карте
        собраны парки с ровными дорожками, детские площадки и комнаты матери и
        ребёнка.
      </p>
      <div className="flex flex-wrap gap-[6px] pt-[4px]">
        <Link
          href="/"
          className="px-[12px] py-[6px] rounded-full bg-[#007de4] text-white text-[12px] font-medium"
        >
          Доска объявлений
        </Link>
        {SEO_CATEGORIES.slice(0, 6).map((cat) => (
          <Link
            key={cat.slug}
            href={`/category/${cat.slug}`}
            className="px-[12px] py-[6px] rounded-full bg-white text-[#323232] text-[12px] font-medium shadow-[0_2px_8px_rgba(0,30,80,0.03)]"
          >
            {cat.name}
          </Link>
        ))}
      </div>
    </section>
  );

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }}
      />
      <AppShell initialTab="map" skipSplash seoFooter={mapFooter} />
    </>
  );
}
