import { AppShell } from "@/components/AppShell";
import { getPublicInitialBoardData } from "@/lib/seo";

export const revalidate = 120;

export default async function HomePage() {
  const { listings, categories } = await getPublicInitialBoardData();

  return (
    <>
      <h1 className="sr-only">
        Kido Desk — Доска детских объявлений, услуг, нянь и карта чистого воздуха в Бишкеке
      </h1>
      <AppShell
        initialListings={listings}
        initialCategories={categories}
      />
    </>
  );
}
