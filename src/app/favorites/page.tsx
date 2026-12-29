import { Suspense } from "react";
import type { Metadata } from "next";
import { FavoritesClient } from "@/components/favorites/FavoritesClient";

export const metadata: Metadata = {
  title: "Избранное и семейная подборка",
  description:
    "Сохранённые детские товары и услуги на Kido Desk в Бишкеке. Поделитесь подборкой в WhatsApp с мужем или бабушкой.",
};

export default function FavoritesPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-dvh bg-[#e9f0fb] flex items-center justify-center">
          <div className="size-[32px] rounded-full border-2 border-[#007de4] border-t-transparent animate-spin" />
        </div>
      }
    >
      <FavoritesClient />
    </Suspense>
  );
}
