import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { UiconArrowLeft } from "@/components/ui/Uicons";
import {
  SEO_CATEGORIES,
  SEO_LANDINGS,
  SITE_NAME,
  SITE_URL,
  buildFaqPageJsonLd,
  buildRichItemListJsonLd,
  getPublicLandingData,
  safeJsonLd,
} from "@/lib/seo";
import { CategoryFeedClient } from "@/components/board/CategoryFeedClient";
import { SeoFooterBlock } from "@/components/seo/SeoFooterBlock";

export const revalidate = 300;

type Props = {
  params: Promise<{ slug: string }>;
};

export function generateStaticParams() {
  return SEO_LANDINGS.map((landing) => ({ slug: landing.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const landing = SEO_LANDINGS.find((l) => l.slug === slug);

  if (!landing) {
    return {
      title: "Страница не найдена",
      robots: { index: false, follow: false },
    };
  }

  const canonicalPath = `/bishkek/${landing.slug}`;
  const fullUrl = `${SITE_URL}${canonicalPath}`;

  return {
    title: landing.seoTitle,
    description: landing.seoDescription,
    alternates: {
      canonical: canonicalPath,
      languages: {
        "ru-KG": fullUrl,
        ru: fullUrl,
        "x-default": fullUrl,
      },
    },
    openGraph: {
      type: "website",
      url: fullUrl,
      siteName: SITE_NAME,
      title: `${landing.seoTitle} | ${SITE_NAME}`,
      description: landing.seoDescription,
      images: [
        {
          url: "/og-image.png",
          width: 1200,
          height: 630,
          alt: landing.h1,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: `${landing.seoTitle} | ${SITE_NAME}`,
      description: landing.seoDescription,
      images: ["/og-image.png"],
    },
  };
}

export default async function BishkekLandingPage({ params }: Props) {
  const { slug } = await params;
  const { landing, listings } = await getPublicLandingData(slug);

  if (!landing) {
    notFound();
  }

  const pageUrl = `${SITE_URL}/bishkek/${landing.slug}`;
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CollectionPage",
        name: landing.h1,
        description: landing.seoDescription,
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
            name: landing.shortTitle,
            item: pageUrl,
          },
        ],
      },
      buildRichItemListJsonLd(landing.shortTitle, listings.slice(0, 24)),
      ...(landing.faqs.length > 0 ? [buildFaqPageJsonLd(landing.faqs)] : []),
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }}
      />
      <div className="min-h-dvh pb-[44px] px-[19px] md:px-[28px] max-w-[1160px] mx-auto">
        <header className="sticky top-0 z-30 pt-[19px] pb-[12px] bg-[#e9f0fb]/85 backdrop-blur-md flex items-center gap-[12px]">
          <Link
            href="/"
            aria-label="На главную"
            className="size-[45px] rounded-full bg-white flex items-center justify-center text-[#323232] shadow-[0_2px_10px_rgba(0,30,80,0.06)] shrink-0"
          >
            <UiconArrowLeft className="size-[20px]" />
          </Link>
          <h1 className="text-[20px] leading-[1.2] font-semibold text-[#323232]">
            {landing.h1}
          </h1>
        </header>

        <p className="text-[15px] leading-[1.45] text-[#5e6a7d] mb-[12px]">
          {landing.introText}
        </p>

        <nav
          aria-label="Смежные разделы в Бишкеке"
          className="flex gap-[6px] overflow-x-auto no-scrollbar pb-[14px]"
        >
          {SEO_LANDINGS.filter((l) => l.slug !== landing.slug).map((l) => (
            <Link
              key={l.slug}
              href={`/bishkek/${l.slug}`}
              className="px-[12px] py-[6px] rounded-full bg-[#deeaff] text-[#007de4] text-[13.5px] font-medium whitespace-nowrap shrink-0"
            >
              {l.shortTitle}
            </Link>
          ))}
          {SEO_CATEGORIES.filter((c) => c.type === landing.type).map((c) => (
            <Link
              key={c.slug}
              href={`/category/${c.slug}`}
              className="px-[12px] py-[6px] rounded-full bg-white text-[#323232] text-[13.5px] font-medium whitespace-nowrap shrink-0 shadow-[0_2px_8px_rgba(0,30,80,0.03)]"
            >
              {c.name}
            </Link>
          ))}
        </nav>

        <CategoryFeedClient listings={listings} />

        <SeoFooterBlock
          heading={landing.shortTitle}
          body={landing.seoBody}
          faqs={landing.faqs}
          excludeLandingSlug={landing.slug}
        />
      </div>
    </>
  );
}
