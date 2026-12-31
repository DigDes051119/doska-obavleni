import { cache } from "react";
import type { Metadata } from "next";
import { cookies } from "next/headers";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { uuidSchema } from "@/lib/validations/listing";
import {
  SITE_NAME,
  SITE_URL,
  buildProductOfferJsonLd,
  createPublicSupabaseClient,
  getPublicListingById,
  normalizePublicListing,
  safeJsonLd,
} from "@/lib/seo";
import { ListingDetailClient } from "@/components/board/ListingDetailClient";
import { toCdnImageUrl, toCdnImageUrls } from "@/lib/storage/cdn";
import type { ListingWithDetails } from "@/types/database";

const getCachedPublicListing = cache(async (id: string) => {
  return getPublicListingById(id);
});

type Props = {
  params: Promise<{ id: string }>;
};

function formatMetaPrice(listing: ListingWithDetails): string {
  if (listing.price === null || listing.price === undefined) {
    return "Договорная";
  }
  const num = new Intl.NumberFormat("ru-RU").format(listing.price);
  return listing.currency === "USD" ? `${num} $` : `${num} сом`;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  if (!uuidSchema.safeParse(id).success) {
    return {
      title: "Объявление не найдено",
      robots: { index: false, follow: false },
    };
  }

  const listing = await getCachedPublicListing(id);
  if (!listing) {
    return {
      title: "Объявление не найдено",
      robots: { index: false, follow: false },
    };
  }

  const city = listing.location || "Бишкек";
  const priceText = listing.type === "ad" ? `${formatMetaPrice(listing)} — ` : "";
  const categoryName = listing.category?.name || "Детские товары и услуги";
  const title = `${listing.title} (${city})`;
  const cleanDesc = listing.description.replace(/\s+/g, " ").trim().slice(0, 140);
  const description = `${priceText}${categoryName} в ${city}. ${cleanDesc}`;
  const ogImage = listing.images?.[0]
    ? toCdnImageUrl(listing.images[0], { absolute: true })
    : "/og-image.png";

  return {
    title,
    description,
    alternates: {
      canonical: `/listings/${listing.id}`,
      languages: {
        "ru-KG": `${SITE_URL}/listings/${listing.id}`,
        ru: `${SITE_URL}/listings/${listing.id}`,
        "x-default": `${SITE_URL}/listings/${listing.id}`,
      },
    },
    openGraph: {
      type: "article",
      url: `${SITE_URL}/listings/${listing.id}`,
      siteName: SITE_NAME,
      title: `${title} | ${SITE_NAME}`,
      description,
      images: [
        {
          url: ogImage,
          alt: listing.title,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: `${title} | ${SITE_NAME}`,
      description,
      images: [ogImage],
    },
  };
}

export default async function ListingDetailPage({ params }: Props) {
  const { id } = await params;

  if (!uuidSchema.safeParse(id).success) {
    return (
      <div className="min-h-dvh px-[19px] pt-[19px] flex flex-col items-center justify-center text-center gap-[12px]">
        <p className="text-[18px] font-medium text-[#323232]">
          Объявление не найдено
        </p>
        <Link
          href="/"
          className="px-[18px] py-[10px] rounded-full bg-[#007de4] text-white text-[15px] font-medium"
        >
          На главную
        </Link>
      </div>
    );
  }

  const hasAuthCookie = (await cookies())
    .getAll()
    .some((cookie) => cookie.name.startsWith("sb-"));

  let isAuthenticated = false;
  let listing: ListingWithDetails | null = null;

  if (hasAuthCookie) {
    const supabase = await createClient();
    const [authRes, listingRes] = await Promise.all([
      supabase.auth.getUser(),
      supabase
        .from("listings")
        .select(
          `
          *,
          category:categories(id, slug, name, icon),
          author:profiles(id, full_name, avatar_url, phone, city, instagram_url, address_2gis, plan)
          `
        )
        .eq("id", id)
        .maybeSingle(),
    ]);

    isAuthenticated = Boolean(authRes.data.user);

    if (listingRes.data) {
      listing = normalizePublicListing(listingRes.data);
    } else if (!isAuthenticated) {
      listing = await getCachedPublicListing(id);
    }
  } else {
    listing = await getCachedPublicListing(id);
  }

  if (!listing) {
    return (
      <div className="min-h-dvh px-[19px] pt-[19px] flex flex-col items-center justify-center text-center gap-[12px]">
        <p className="text-[18px] font-medium text-[#323232]">
          Объявление не найдено
        </p>
        <Link
          href="/"
          className="px-[18px] py-[10px] rounded-full bg-[#007de4] text-white text-[15px] font-medium"
        >
          На главную
        </Link>
      </div>
    );
  }

  if (!isAuthenticated) {
    const maskedRes = await createPublicSupabaseClient().rpc(
      "get_masked_listing_phone",
      { p_listing_id: listing.id }
    );
    listing = {
      ...listing,
      contact_phone:
        typeof maskedRes.data === "string" ? maskedRes.data : null,
    };
  }

  const listingUrl = `${SITE_URL}/listings/${listing.id}`;
  const currencyCode = listing.currency === "USD" ? "USD" : "KGS";
  const imageList =
    listing.images && listing.images.length > 0
      ? toCdnImageUrls(listing.images, { absolute: true })
      : [`${SITE_URL}/og-image.png`];

  const breadcrumbItems = [
    {
      "@type": "ListItem",
      position: 1,
      name: "Главная",
      item: SITE_URL,
    },
    ...(listing.category
      ? [
          {
            "@type": "ListItem",
            position: 2,
            name: listing.category.name,
            item: `${SITE_URL}/category/${listing.category.slug}`,
          },
          {
            "@type": "ListItem",
            position: 3,
            name: listing.title,
            item: listingUrl,
          },
        ]
      : [
          {
            "@type": "ListItem",
            position: 2,
            name: listing.title,
            item: listingUrl,
          },
        ]),
  ];

  const entitySchema =
    listing.type === "ad"
      ? {
          "@type": "Product",
          name: listing.title,
          description: listing.description,
          image: imageList,
          category: listing.category?.name,
          url: listingUrl,
          offers: buildProductOfferJsonLd(listing, listingUrl),
        }
      : {
          "@type": "Service",
          name: listing.title,
          description: listing.description,
          image: imageList,
          serviceType: listing.category?.name || "Услуги для детей и родителей",
          areaServed: listing.location || "Бишкек",
          url: listingUrl,
          provider: {
            "@type": "Person",
            name: listing.author?.full_name || "Специалист Kido Desk",
          },
          ...(listing.price !== null && listing.price !== undefined
            ? {
                offers: {
                  "@type": "Offer",
                  priceCurrency: currencyCode,
                  price: listing.price,
                  url: listingUrl,
                },
              }
            : {}),
        };

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        itemListElement: breadcrumbItems,
      },
      entitySchema,
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }}
      />
      <ListingDetailClient
        listing={listing}
        isAuthenticated={isAuthenticated}
      />
    </>
  );
}
