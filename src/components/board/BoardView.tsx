"use client";

import { useState, useEffect, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X } from "lucide-react";
import { TopHeader } from "./TopHeader";
import { ListingCard } from "./ListingCard";
import { BoardSkeleton } from "@/components/ui/Skeletons";
import { BottomNav } from "@/components/navigation/BottomNav";
import type { Category, ListingType, ListingWithDetails } from "@/types/database";

const DEMO_LISTINGS: ListingWithDetails[] = [
  ...Array.from({ length: 6 }).map((_, i) => ({
    id: `demo-ad-${i + 1}`,
    user_id: "demo-user",
    category_id: 1,
    type: "ad" as const,
    title: "Коляска Тутис 2 в 1",
    description:
      "Продаем коляску Тутис 2 в 1 очень мягкая подвеска брали за 75к",
    price: 75000,
    currency: "KZT",
    location: "Алматы",
    images: [
      "/figma/2a172.png",
      "/figma/2a172.png",
      "/figma/2a172.png",
    ],
    status: "active" as const,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    category: { id: 1, slug: "kids", name: "Детское", icon: "baby" },
    author: {
      id: "demo-user",
      full_name: "Алия",
      avatar_url: null,
      phone: null,
      city: "Алматы",
    },
  })),
  ...[
    "Педиатр",
    "Детский стоматолог",
    "Педиатр",
    "Педиатр",
    "Педиатр",
    "Детский стоматолог",
  ].map((title, i) => ({
    id: `demo-service-${i + 1}`,
    user_id: "demo-user",
    category_id: 8,
    type: "service" as const,
    title,
    description:
      "Продаем коляску Тутис 2 в 1 очень мягкая подвеска брали за 75к",
    price: null,
    currency: "KZT",
    location: "Алматы",
    images: [
      "/figma/2a172.png",
      "/figma/2a172.png",
      "/figma/2a172.png",
    ],
    status: "active" as const,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    category: { id: 8, slug: "health", name: "Здоровье", icon: "heart" },
    author: {
      id: "demo-user",
      full_name: "Клиника",
      avatar_url: null,
      phone: null,
      city: "Алматы",
    },
  })),
];

interface BoardViewProps {
  onSelectListing?: (listing: ListingWithDetails) => void;
  hideBottomNav?: boolean;
}

export function BoardView({ onSelectListing, hideBottomNav = false }: BoardViewProps = {}) {
  const [activeType, setActiveType] = useState<ListingType>("ad");
  const [searchQuery, setSearchQuery] = useState("");
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [selectedCategoryId, setSelectedCategoryId] = useState<number | null>(null);
  const [sortOrder, setSortOrder] = useState<"newest" | "price_asc" | "price_desc">("newest");

  const [listings, setListings] = useState<ListingWithDetails[]>(DEMO_LISTINGS);
  const [categories, setCategories] = useState<Category[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setIsLoading(true);
    async function load() {
      try {
        const params = new URLSearchParams({ type: activeType, sort: sortOrder });
        if (searchQuery.trim()) params.set("q", searchQuery.trim());
        if (selectedCategoryId) params.set("category_id", String(selectedCategoryId));

        const res = await fetch(`/api/listings?${params.toString()}`);
        if (!res.ok) return;
        const json = await res.json();
        if (!cancelled && Array.isArray(json.listings) && json.listings.length > 0) {
          setListings(json.listings);
        }
      } catch {
        // Keep demo listings when backend env is not yet configured
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [activeType, searchQuery, selectedCategoryId, sortOrder]);

  useEffect(() => {
    let cancelled = false;
    async function loadCategories() {
      try {
        const res = await fetch(`/api/categories?type=${activeType}`);
        if (!res.ok) return;
        const json = await res.json();
        if (!cancelled && Array.isArray(json.categories)) {
          setCategories(json.categories);
        }
      } catch {
        // Ignore if not configured
      }
    }
    loadCategories();
    return () => {
      cancelled = true;
    };
  }, [activeType]);

  const visibleListings = useMemo(() => {
    return listings.filter((item) => {
      if (item.type !== activeType) return false;
      if (selectedCategoryId && item.category_id !== selectedCategoryId) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          item.title.toLowerCase().includes(q) ||
          item.description.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [listings, activeType, selectedCategoryId, searchQuery]);

  return (
    <div className="h-dvh overflow-hidden">
      <TopHeader
        activeType={activeType}
        onTypeChange={(t) => {
          setActiveType(t);
          setSelectedCategoryId(null);
        }}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        isSearchOpen={isSearchOpen}
        onToggleSearch={() => setIsSearchOpen((prev) => !prev)}
        onOpenFilter={() => setIsFilterOpen(true)}
        hasActiveFilters={selectedCategoryId !== null || sortOrder !== "newest"}
      />

      {/* 2-Column Card Grid matching Figma (px-[19px], gap-[7px], top-[85px], rounded-t-[28px] scroll viewport) */}
      <main className="mt-[85px] mx-[19px] h-[calc(100dvh-85px)] overflow-y-auto no-scrollbar rounded-t-[28px] pb-[104px]">
        {isLoading ? (
          <BoardSkeleton />
        ) : (
          <>
            <div className="grid grid-cols-2 gap-[7px]">
              {visibleListings.map((item, idx) => (
                <ListingCard
                  key={item.id}
                  listing={item}
                  index={idx}
                  onSelect={onSelectListing}
                />
              ))}
            </div>

            {visibleListings.length === 0 && (
              <div className="py-16 text-center text-[13px] text-[#8a94a6]">
                Ничего не найдено
              </div>
            )}
          </>
        )}
      </main>

      {/* Filter Bottom Sheet (Apple-style spring) */}
      <AnimatePresence>
        {isFilterOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsFilterOpen(false)}
              className="fixed inset-0 bg-black/25 backdrop-blur-[2px] z-50"
            />
            <motion.div
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", stiffness: 360, damping: 32 }}
              drag="y"
              dragConstraints={{ top: 0, bottom: 0 }}
              dragElastic={{ top: 0, bottom: 0.45 }}
              onDragEnd={(_, info) => {
                if (info.offset.y > 100 || info.velocity.y > 400) {
                  setIsFilterOpen(false);
                }
              }}
              className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[393px] bg-white rounded-t-[28px] p-[20px] z-50 shadow-2xl touch-none"
            >
              <div className="w-[36px] h-[4px] bg-[#e2e8f0] rounded-full mx-auto mb-[16px]" />
              <div className="flex items-center justify-between mb-[16px]">
                <h2 className="text-[18px] font-semibold text-[#323232]">Фильтры</h2>
                <button
                  type="button"
                  onClick={() => setIsFilterOpen(false)}
                  className="size-[32px] rounded-full bg-[#f0f4fa] flex items-center justify-center text-[#323232]"
                >
                  <X className="size-[16px]" />
                </button>
              </div>

              <div className="space-y-[16px]">
                <div>
                  <p className="text-[12px] font-medium text-[#8a94a6] mb-[8px]">
                    Сортировка
                  </p>
                  <div className="flex flex-wrap gap-[8px]">
                    {[
                      { id: "newest" as const, label: "Сначала новые" },
                      { id: "price_asc" as const, label: "Дешевле" },
                      { id: "price_desc" as const, label: "Дороже" },
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setSortOrder(opt.id)}
                        className={`px-[12px] py-[7px] rounded-full text-[12px] font-medium transition-colors ${
                          sortOrder === opt.id
                            ? "bg-[#007de4] text-white"
                            : "bg-[#f0f4fa] text-[#323232]"
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                {categories.length > 0 && (
                  <div>
                    <p className="text-[12px] font-medium text-[#8a94a6] mb-[8px]">
                      Категория
                    </p>
                    <div className="flex flex-wrap gap-[8px]">
                      <button
                        type="button"
                        onClick={() => setSelectedCategoryId(null)}
                        className={`px-[12px] py-[7px] rounded-full text-[12px] font-medium ${
                          selectedCategoryId === null
                            ? "bg-[#007de4] text-white"
                            : "bg-[#f0f4fa] text-[#323232]"
                        }`}
                      >
                        Все
                      </button>
                      {categories.map((cat) => (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() => setSelectedCategoryId(cat.id)}
                          className={`px-[12px] py-[7px] rounded-full text-[12px] font-medium ${
                            selectedCategoryId === cat.id
                              ? "bg-[#007de4] text-white"
                              : "bg-[#f0f4fa] text-[#323232]"
                          }`}
                        >
                          {cat.name}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => setIsFilterOpen(false)}
                  className="w-full h-[46px] rounded-full bg-[#007de4] text-white text-[14px] font-medium mt-[8px]"
                >
                  Применить
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {!hideBottomNav && <BottomNav activeTab="board" />}
    </div>
  );
}
