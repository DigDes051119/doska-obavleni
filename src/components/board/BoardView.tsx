"use client";

import { useState, useEffect, useMemo, useRef } from "react";
import Link from "next/link";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "framer-motion";
import { X } from "lucide-react";
import { TopHeader } from "./TopHeader";
import { ListingCard } from "./ListingCard";
import { BoardSkeleton } from "@/components/ui/Skeletons";
import { BottomNav } from "@/components/navigation/BottomNav";
import { SEO_CATEGORIES } from "@/lib/seo";
import type { Category, ListingType, ListingWithDetails } from "@/types/database";

interface BoardViewProps {
  onSelectListing?: (listing: ListingWithDetails) => void;
  hideBottomNav?: boolean;
  initialListings?: ListingWithDetails[];
  initialCategories?: Category[];
}

export function BoardView({
  onSelectListing,
  hideBottomNav = false,
  initialListings,
  initialCategories,
}: BoardViewProps = {}) {
  const [activeType, setActiveType] = useState<ListingType>("ad");
  const [searchQuery, setSearchQuery] = useState("");
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [selectedCategoryId, setSelectedCategoryId] = useState<number | null>(null);
  const [sortOrder, setSortOrder] = useState<"newest" | "price_asc" | "price_desc">("newest");

  const hasInitialListings = Boolean(initialListings && initialListings.length > 0);
  const hasInitialCategories = Boolean(
    initialCategories && initialCategories.length > 0
  );
  const usedInitialDataRef = useRef(hasInitialListings);
  const usedInitialCatRef = useRef(hasInitialCategories);

  const [listings, setListings] = useState<ListingWithDetails[]>(
    initialListings ?? []
  );
  const [categories, setCategories] = useState<Category[]>(
    initialCategories ?? []
  );
  const [isLoading, setIsLoading] = useState(!hasInitialListings);

  useEffect(() => {
    if (
      usedInitialDataRef.current &&
      activeType === "ad" &&
      !searchQuery.trim() &&
      selectedCategoryId === null &&
      sortOrder === "newest"
    ) {
      usedInitialDataRef.current = false;
      return;
    }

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
        if (!cancelled && Array.isArray(json.listings)) {
          setListings(json.listings);
        }
      } catch {
        // Ignore transient network errors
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
    if (usedInitialCatRef.current && activeType === "ad") {
      usedInitialCatRef.current = false;
      return;
    }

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

      {/* Fixed Horizontal Category Pills under TopHeader (for both Ads and Services) */}
      <nav
        aria-label="Разделы Kido Desk в Бишкеке"
        className="fixed top-[72px] left-1/2 -translate-x-1/2 w-full max-w-[430px] md:top-[154px] md:left-0 md:right-0 md:translate-x-0 md:w-auto md:max-w-none z-20 bg-[#e9f0fb] px-[19px] md:px-0 pt-[6px] md:pt-[8px] pb-[10px] md:pb-[12px]"
      >
        <div className="max-w-[1920px] mx-auto md:px-[36px] flex items-center gap-[6px] md:gap-[10px] overflow-x-auto no-scrollbar">
          {SEO_CATEGORIES.filter((cat) => cat.type === activeType).map((cat) => {
            const isSelected = selectedCategoryId === cat.id;
            return (
              <Link
                key={cat.slug}
                href={`/category/${cat.slug}`}
                onClick={(e) => {
                  e.preventDefault();
                  if (isSelected) {
                    setSelectedCategoryId(null);
                  } else {
                    setActiveType(cat.type);
                    setSelectedCategoryId(cat.id);
                  }
                }}
                className={`px-[12px] py-[6px] md:px-[16px] md:py-[9px] rounded-full text-[14px] font-medium whitespace-nowrap shrink-0 transition-colors ${
                  isSelected
                    ? "bg-[#007de4] text-white"
                    : "bg-white text-[#323232] shadow-[0_2px_8px_rgba(0,30,80,0.03)] hover:bg-[#f4f8ff]"
                }`}
              >
                {cat.name}
              </Link>
            );
          })}
        </div>
      </nav>

      {/* Responsive Card Grid: 2 cols mobile, 3-6 cols desktop */}
      <main className="mt-[116px] md:mt-[132px] mx-[19px] md:mx-0 h-[calc(100dvh-116px)] md:h-[calc(100dvh-212px)] overflow-y-auto no-scrollbar rounded-t-[28px] pb-[104px] md:pb-[40px]">
        <div className="max-w-[1920px] mx-auto md:px-[36px]">
          {isLoading ? (
            <BoardSkeleton />
          ) : (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-[7px] md:gap-[20px]">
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
                <div className="bg-white rounded-[28px] p-[28px] text-center space-y-[12px] shadow-[0_2px_12px_rgba(0,30,80,0.03)] max-w-[420px] mx-auto mt-[16px]">
                  <img
                    src="/illustrations/empty-board.jpg"
                    alt="Пока пусто"
                    className="size-[136px] mx-auto object-contain rounded-[20px]"
                  />
                  <div className="space-y-[4px]">
                    <p className="text-[18px] font-semibold text-[#323232]">
                      Пока ничего нет
                    </p>
                    <p className="text-[14px] text-[#8a94a6]">
                      {activeType === "ad"
                        ? "Здесь появятся объявления от родителей"
                        : "Здесь появятся проверенные услуги"}
                    </p>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </main>

      {/* Filter Bottom Sheet (Portal to body so it's always above BottomNav) */}
      {typeof document !== "undefined" &&
        createPortal(
          <AnimatePresence>
            {isFilterOpen && (
              <>
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  onClick={() => setIsFilterOpen(false)}
                  className="fixed inset-0 bg-black/25 backdrop-blur-[2px] z-[100]"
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
                  className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[430px] md:bottom-auto md:top-1/2 md:-translate-y-1/2 md:max-w-[440px] md:rounded-[28px] bg-white rounded-t-[28px] p-[20px] z-[100] shadow-2xl touch-none"
                >
              <div className="w-[36px] h-[4px] bg-[#e2e8f0] rounded-full mx-auto mb-[16px]" />
              <div className="flex items-center justify-between mb-[16px]">
                <h2 className="text-[20px] font-semibold text-[#323232]">Фильтры</h2>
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
                  <p className="text-[14px] font-medium text-[#8a94a6] mb-[8px]">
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
                        className={`px-[12px] py-[7px] rounded-full text-[14px] font-medium transition-colors ${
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
                    <p className="text-[14px] font-medium text-[#8a94a6] mb-[8px]">
                      Категория
                    </p>
                    <div className="flex flex-wrap gap-[8px]">
                      <button
                        type="button"
                        onClick={() => setSelectedCategoryId(null)}
                        className={`px-[12px] py-[7px] rounded-full text-[14px] font-medium ${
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
                          className={`px-[12px] py-[7px] rounded-full text-[14px] font-medium ${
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
                  className="w-full h-[46px] rounded-full bg-[#007de4] text-white text-[16px] font-medium mt-[8px]"
                >
                  Применить
                </button>
              </div>
            </motion.div>
              </>
            )}
          </AnimatePresence>,
          document.body
        )}

      {!hideBottomNav && <BottomNav activeTab="board" />}
    </div>
  );
}
