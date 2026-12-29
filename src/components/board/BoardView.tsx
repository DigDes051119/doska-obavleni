"use client";

import { useState, useEffect, useMemo, useRef, type ReactNode } from "react";
import Link from "next/link";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "framer-motion";
import { X, Baby, BellRing, SlidersHorizontal } from "lucide-react";
import { TopHeader } from "./TopHeader";
import { ListingCard } from "./ListingCard";
import { ChildProfileModal } from "./ChildProfileModal";
import { ProductRadarModal } from "./ProductRadarModal";
import { BoardSkeleton } from "@/components/ui/Skeletons";
import { BottomNav } from "@/components/navigation/BottomNav";
import { SEO_CATEGORIES } from "@/lib/seo";
import { useFavorites } from "@/lib/favorites";
import {
  CHILD_PROFILE_EVENT,
  getAgeGroupLabel,
  getLocalChildProfile,
  matchesChildProfile,
  saveLocalChildProfile,
  type ChildProfile,
} from "@/lib/listing-features";
import type { Category, ListingType, ListingWithDetails } from "@/types/database";

interface BoardViewProps {
  onSelectListing?: (listing: ListingWithDetails) => void;
  hideBottomNav?: boolean;
  initialListings?: ListingWithDetails[];
  initialCategories?: Category[];
  seoFooter?: ReactNode;
}

export function BoardView({
  onSelectListing,
  hideBottomNav = false,
  initialListings,
  initialCategories,
  seoFooter,
}: BoardViewProps = {}) {
  const [activeType, setActiveType] = useState<ListingType>("ad");
  const [searchQuery, setSearchQuery] = useState("");
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [selectedCategoryId, setSelectedCategoryId] = useState<number | null>(null);
  const [sortOrder, setSortOrder] = useState<"newest" | "price_asc" | "price_desc">("newest");

  const { count: favoritesCount } = useFavorites();
  const [childProfile, setChildProfile] = useState<ChildProfile | null>(null);
  const [isChildFilterActive, setIsChildFilterActive] = useState(false);
  const [isChildModalOpen, setIsChildModalOpen] = useState(false);
  const [isRadarModalOpen, setIsRadarModalOpen] = useState(false);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const qParam = params.get("q");
      if (qParam && qParam.trim()) {
        setSearchQuery(qParam.trim());
        setIsSearchOpen(true);
      }
      const typeParam = params.get("type");
      if (typeParam === "service" || typeParam === "ad") {
        setActiveType(typeParam);
      }
      if (params.get("filter") === "1") {
        setIsFilterOpen(true);
      }
    }

    const local = getLocalChildProfile();
    if (local) setChildProfile(local);

    function onChildChanged(e: Event) {
      const detail = (e as CustomEvent<ChildProfile | null>).detail;
      setChildProfile(detail ?? null);
      if (!detail) setIsChildFilterActive(false);
    }
    window.addEventListener(CHILD_PROFILE_EVENT, onChildChanged);

    // Sync from server profile if signed in and no local profile yet
    fetch("/api/profile")
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        const serverChild = json?.profile?.child_profile as ChildProfile | null | undefined;
        if (serverChild && !getLocalChildProfile()) {
          saveLocalChildProfile(serverChild);
          setChildProfile(serverChild);
        }
      })
      .catch(() => {});

    return () => window.removeEventListener(CHILD_PROFILE_EVENT, onChildChanged);
  }, []);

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
      if (isChildFilterActive && childProfile && !matchesChildProfile(item, childProfile)) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          item.title.toLowerCase().includes(q) ||
          item.description.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [listings, activeType, selectedCategoryId, searchQuery, isChildFilterActive, childProfile]);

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
        hasActiveFilters={selectedCategoryId !== null || sortOrder !== "newest" || isChildFilterActive}
        favoritesCount={favoritesCount}
      />

      {/* Fixed Horizontal Category Pills under TopHeader (for both Ads and Services) */}
      <nav
        aria-label="Разделы Kido Desk в Бишкеке"
        className="fixed top-[72px] left-1/2 -translate-x-1/2 w-full max-w-[430px] md:top-[154px] md:left-0 md:right-0 md:translate-x-0 md:w-auto md:max-w-none z-20 bg-[#e9f0fb] pt-[6px] md:pt-[8px] pb-[10px] md:pb-[12px]"
      >
        <div className="max-w-[1920px] mx-auto px-[19px] md:px-[36px] flex items-center gap-[6px] md:gap-[10px] overflow-x-auto no-scrollbar">
          {/* Child Profile Smart Filter Pill */}
          <div className="flex items-center gap-[4px] shrink-0">
            <button
              type="button"
              onClick={() => {
                if (!childProfile) {
                  setIsChildModalOpen(true);
                } else {
                  setIsChildFilterActive((prev) => !prev);
                }
              }}
              className={`px-[12px] py-[6px] md:px-[16px] md:py-[9px] rounded-full text-[14px] font-medium whitespace-nowrap shrink-0 inline-flex items-center gap-[5px] transition-colors ${
                isChildFilterActive && childProfile
                  ? "bg-[#007de4] text-white shadow-[0_2px_10px_rgba(0,125,228,0.28)]"
                  : "bg-white text-[#323232] shadow-[0_2px_8px_rgba(0,30,80,0.03)] hover:bg-[#f4f8ff]"
              }`}
            >
              <Baby
                className={`size-[15px] shrink-0 ${
                  isChildFilterActive && childProfile
                    ? "text-white"
                    : "text-[#007de4]"
                }`}
              />
              <span>
                {childProfile
                  ? `${childProfile.name ? `${childProfile.name} · ` : ""}${getAgeGroupLabel(childProfile.ageGroup, true) ?? "Малыш"}`
                  : "Для моего малыша"}
              </span>
            </button>
            {childProfile && (
              <button
                type="button"
                onClick={() => setIsChildModalOpen(true)}
                aria-label="Изменить профиль малыша"
                title="Изменить профиль малыша"
                className="size-[32px] md:size-[36px] rounded-full bg-white text-[#007de4] flex items-center justify-center shrink-0 shadow-[0_2px_8px_rgba(0,30,80,0.03)] hover:bg-[#f4f8ff]"
              >
                <SlidersHorizontal className="size-[14px]" />
              </button>
            )}
          </div>

          {/* Search Radar Quick Pill (appears when user is searching) */}
          {searchQuery.trim().length >= 2 && (
            <button
              type="button"
              onClick={() => setIsRadarModalOpen(true)}
              className="px-[12px] py-[6px] md:px-[16px] md:py-[9px] rounded-full text-[14px] font-medium whitespace-nowrap shrink-0 inline-flex items-center gap-[5px] bg-[#e8f8ee] text-[#15803d] hover:bg-[#daf3e4] transition-colors"
            >
              <BellRing className="size-[14px] shrink-0" />
              Радар
            </button>
          )}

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
      <main className="mt-[128px] md:mt-[132px] mx-[19px] md:mx-0 h-[calc(100dvh-128px)] md:h-[calc(100dvh-212px)] overflow-y-auto no-scrollbar rounded-t-[28px] pb-[104px] md:pb-[40px]">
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
                        ? "Включите радар — и мы сообщим, как только появится нужное"
                        : "Здесь появятся проверенные услуги"}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsRadarModalOpen(true)}
                    className="h-[44px] px-[20px] rounded-full bg-[#007de4] text-white text-[14.5px] font-medium inline-flex items-center justify-center gap-[7px] shadow-[0_4px_14px_rgba(0,125,228,0.24)] active:scale-95 transition-transform"
                  >
                    <BellRing className="size-[16px]" />
                    Включить радар на этот запрос
                  </button>
                </div>
              )}
            </>
          )}
          {seoFooter}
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

                <div className="grid grid-cols-2 gap-[8px] pt-[4px]">
                  <button
                    type="button"
                    onClick={() => {
                      setIsFilterOpen(false);
                      setIsChildModalOpen(true);
                    }}
                    className="h-[44px] rounded-full bg-[#deeaff] text-[#007de4] text-[14px] font-medium flex items-center justify-center gap-[6px]"
                  >
                    <Baby className="size-[16px]" />
                    Профиль малыша
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsFilterOpen(false);
                      setIsRadarModalOpen(true);
                    }}
                    className="h-[44px] rounded-full bg-[#e8f8ee] text-[#15803d] text-[14px] font-medium flex items-center justify-center gap-[6px]"
                  >
                    <BellRing className="size-[15px]" />
                    Радар товара
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setIsFilterOpen(false)}
                  className="w-full h-[46px] rounded-full bg-[#007de4] text-white text-[16px] font-medium mt-[4px]"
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

      <ChildProfileModal
        isOpen={isChildModalOpen}
        initialProfile={childProfile}
        onClose={() => setIsChildModalOpen(false)}
        onSaved={(profile) => {
          setChildProfile(profile);
          setIsChildFilterActive(Boolean(profile));
        }}
      />

      <ProductRadarModal
        isOpen={isRadarModalOpen}
        onClose={() => setIsRadarModalOpen(false)}
        defaultQuery={searchQuery.trim()}
        defaultType={activeType}
        defaultCategoryId={selectedCategoryId}
        defaultAgeGroup={childProfile?.ageGroup ?? null}
      />

      {!hideBottomNav && <BottomNav activeTab="board" />}
    </div>
  );
}
