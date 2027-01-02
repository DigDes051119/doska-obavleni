import { AppShell } from "@/components/AppShell";
import {
  HOME_FAQS,
  buildFaqPageJsonLd,
  buildRichItemListJsonLd,
  getPublicInitialBoardData,
  safeJsonLd,
} from "@/lib/seo";

export const revalidate = 120;

export default async function HomePage() {
  const { listings, categories, catalogCounts, categoryCountsByCatalog } =
    await getPublicInitialBoardData();

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      buildRichItemListJsonLd(
        "Детские вещи и объявления в Бишкеке",
        listings.slice(0, 20)
      ),
      buildFaqPageJsonLd(HOME_FAQS),
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }}
      />
      <h1 className="sr-only">
        Детские вещи в Бишкеке — доска объявлений, детская одежда, коляски, игрушки, услуги и карта воздуха | Kido Desk
      </h1>
      <AppShell
        initialListings={listings}
        initialCategories={categories}
        initialCatalogCounts={catalogCounts}
        initialCategoryCountsByCatalog={categoryCountsByCatalog}
      />
    </>
  );
}
