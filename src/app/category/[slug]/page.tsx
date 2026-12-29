import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import {
  SEO_CATEGORIES,
  SITE_NAME,
  SITE_URL,
  buildRichItemListJsonLd,
  getPublicCategoryData,
  safeJsonLd,
} from "@/lib/seo";
import { CategoryFeedClient } from "@/components/board/CategoryFeedClient";
import { SeoFooterBlock } from "@/components/seo/SeoFooterBlock";

export const revalidate = 300;

type Props = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const cat = SEO_CATEGORIES.find((c) => c.slug === slug);

  if (!cat) {
    return {
      title: "Категория не найдена",
      robots: { index: false, follow: false },
    };
  }

  return {
    title: cat.seoTitle,
    description: cat.seoDescription,
    alternates: {
      canonical: `/category/${cat.slug}`,
      languages: {
        "ru-KG": `${SITE_URL}/category/${cat.slug}`,
        ru: `${SITE_URL}/category/${cat.slug}`,
        "x-default": `${SITE_URL}/category/${cat.slug}`,
      },
    },
    openGraph: {
      type: "website",
      url: `${SITE_URL}/category/${cat.slug}`,
      siteName: SITE_NAME,
      title: `${cat.seoTitle} | ${SITE_NAME}`,
      description: cat.seoDescription,
      images: [
        {
          url: "/og-image.png",
          width: 1200,
          height: 630,
          alt: cat.seoTitle,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: `${cat.seoTitle} | ${SITE_NAME}`,
      description: cat.seoDescription,
      images: ["/og-image.png"],
    },
  };
}

export default async function CategoryPage({ params }: Props) {
  const { slug } = await params;
  const { category, listings } = await getPublicCategoryData(slug);

  if (!category) {
    notFound();
  }

  const pageUrl = `${SITE_URL}/category/${category.slug}`;
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CollectionPage",
        name: category.seoTitle,
        description: category.seoDescription,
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
            name: category.name,
            item: pageUrl,
          },
        ],
      },
      buildRichItemListJsonLd(category.name, listings.slice(0, 24)),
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
            <ArrowLeft className="size-[20px]" strokeWidth={1.85} />
          </Link>
          <h1 className="text-[20px] leading-[1.2] font-semibold text-[#323232]">
            {category.seoTitle}
          </h1>
        </header>

        <p className="text-[15px] leading-[1.45] text-[#5e6a7d] mb-[12px]">
          {category.seoDescription}
        </p>

        <nav
          aria-label="Другие категории"
          className="flex gap-[6px] overflow-x-auto no-scrollbar pb-[12px]"
        >
          <Link
            href="/map"
            className="px-[12px] py-[6px] rounded-full bg-[#deeaff] text-[#007de4] text-[14px] font-medium whitespace-nowrap shrink-0"
          >
            Карта воздуха и парков
          </Link>
          {SEO_CATEGORIES.filter((c) => c.slug !== category.slug).map((c) => (
            <Link
              key={c.slug}
              href={`/category/${c.slug}`}
              className="px-[12px] py-[6px] rounded-full bg-white text-[#323232] text-[14px] font-medium whitespace-nowrap shrink-0 shadow-[0_2px_8px_rgba(0,30,80,0.03)]"
            >
              {c.name}
            </Link>
          ))}
        </nav>

        <CategoryFeedClient listings={listings} />

        <SeoFooterBlock
          heading={category.seoTitle}
          body={category.seoDescription}
        />
      </div>
    </>
  );
}
