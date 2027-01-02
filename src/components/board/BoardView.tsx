"use client";

import { useState, useEffect, useMemo, useRef, useCallback, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  UiconBaby,
  UiconBellRing,
  UiconCross,
  UiconSliders,
  UiconSparkles,
} from "@/components/ui/Uicons";
import { TopHeader } from "./TopHeader";
import {
  CATALOG_TITLES,
  MobileCatalogSection,
  type CatalogKey,
  type ClinicSubTab,
} from "./MobileCatalogSection";
import { ListingCard } from "./ListingCard";
import { ChildProfileModal } from "./ChildProfileModal";
import { ProductRadarModal } from "./ProductRadarModal";
import { BoardSkeleton } from "@/components/ui/Skeletons";
import { BottomNav } from "@/components/navigation/BottomNav";
import { BISHKEK_CLINICS } from "@/lib/bishkek-clinics";
import { hasSupabaseAuthCookie } from "@/lib/in-app-browser";
import { IOS_BEZIER } from "@/lib/motion";
import {
  rankListingsForUser,
  recordCategoryVisit,
  recordListingView,
  recordSearchQuery,
} from "@/lib/personalization";
import {
  CHILD_PROFILE_EVENT,
  getAgeGroupLabel,
  getLocalChildProfile,
  matchesChildProfile,
  saveLocalChildProfile,
  type ChildProfile,
} from "@/lib/listing-features";
import type { CatalogCounts, CategoryCountsByCatalog } from "@/lib/seo";
import type { Category, ListingType, ListingWithDetails } from "@/types/database";

interface BoardViewProps {
  onSelectListing?: (listing: ListingWithDetails) => void;
  hideBottomNav?: boolean;
  initialListings?: ListingWithDetails[];
  initialCategories?: Category[];
  initialCatalogCounts?: CatalogCounts;
  initialCategoryCountsByCatalog?: CategoryCountsByCatalog;
  seoFooter?: ReactNode;
}

export function BoardView({
  onSelectListing,
  hideBottomNav = false,
  initialListings,
  initialCategories,
  initialCatalogCounts,
  initialCategoryCountsByCatalog,
  seoFooter,
}: BoardViewProps = {}) {
  const [activeType, setActiveType] = useState<ListingType>("ad");
  const [activeCatalog, setActiveCatalog] = useState<CatalogKey | null>(null);
  const [catalogDirection, setCatalogDirection] = useState<number>(1);
  const [hasNavigatedCatalog, setHasNavigatedCatalog] = useState(false);
  const [clinicSubTab, setClinicSubTab] = useState<ClinicSubTab>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [selectedCategoryId, setSelectedCategoryId] = useState<number | null>(null);
  const [sortOrder, setSortOrder] = useState<"newest" | "price_asc" | "price_desc">("newest");

  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [childProfile, setChildProfile] = useState<ChildProfile | null>(null);
  const [isChildFilterActive, setIsChildFilterActive] = useState(false);
  const [isChildModalOpen, setIsChildModalOpen] = useState(false);
  const [isRadarModalOpen, setIsRadarModalOpen] = useState(false);
  const [personalizationVersion, setPersonalizationVersion] = useState(0);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const qParam = params.get("q");
      if (qParam && qParam.trim()) {
        setSearchQuery(qParam.trim());
      }
      const typeParam = params.get("type");
      if (typeParam === "service") {
        setActiveType("service");
        setActiveCatalog("services");
      } else if (typeParam === "ad") {
        setActiveType("ad");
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

    // Sync profile ID & child profile from server only when user has an auth cookie
    if (hasSupabaseAuthCookie()) {
      fetch("/api/profile")
        .then((res) => (res.ok ? res.json() : null))
        .then((json) => {
          if (json?.profile?.id) {
            setCurrentUserId(String(json.profile.id));
          }
          const serverChild = json?.profile?.child_profile as ChildProfile | null | undefined;
          if (serverChild && !getLocalChildProfile()) {
            saveLocalChildProfile(serverChild);
            setChildProfile(serverChild);
          }
        })
        .catch(() => {});
    }

    return () => window.removeEventListener(CHILD_PROFILE_EVENT, onChildChanged);
  }, []);

  // Debounced search signal recording for personalized feed
  useEffect(() => {
    const q = searchQuery.trim();
    if (q.length < 2) return;
    const timer = window.setTimeout(() => {
      recordSearchQuery(q, currentUserId);
      setPersonalizationVersion((v) => v + 1);
    }, 600);
    return () => window.clearTimeout(timer);
  }, [searchQuery, currentUserId]);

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
  const [page, setPage] = useState(1);
  const [totalListings, setTotalListings] = useState(initialListings?.length ?? 0);
  const [isLoadingMore, setIsLoadingMore] = useState(false);

  // Load active listings from API when switching catalogs, searching, filtering, or sorting
  useEffect(() => {
    if (
      usedInitialDataRef.current &&
      activeCatalog === null &&
      !searchQuery.trim() &&
      selectedCategoryId === null &&
      sortOrder === "newest"
    ) {
      usedInitialDataRef.current = false;
      return;
    }

    // Home feed without active catalog/search/filter restores balanced initial SSR showcase
    if (
      hasInitialListings &&
      activeCatalog === null &&
      !searchQuery.trim() &&
      selectedCategoryId === null &&
      sortOrder === "newest"
    ) {
      setListings(initialListings ?? []);
      setPage(1);
      setTotalListings(initialListings?.length ?? 0);
      setIsLoading(false);
      return;
    }

    if (activeCatalog === "clinics" && clinicSubTab === "hospitals") {
      setListings([]);
      setPage(1);
      setTotalListings(0);
      setIsLoading(false);
      return;
    }

    let cancelled = false;
    setIsLoading(true);
    setPage(1);
    async function load() {
      try {
        const params = new URLSearchParams({
          sort: sortOrder,
          page: "1",
          limit: "24",
        });
        if (activeCatalog) params.set("catalog", activeCatalog);
        if (searchQuery.trim()) params.set("q", searchQuery.trim());
        if (selectedCategoryId) params.set("category_id", String(selectedCategoryId));

        const res = await fetch(`/api/listings?${params.toString()}`);
        if (!res.ok) return;
        const json = await res.json();
        if (!cancelled && Array.isArray(json.listings)) {
          setListings(json.listings);
          setTotalListings(Number(json.pagination?.total ?? json.listings.length));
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
  }, [
    activeCatalog,
    clinicSubTab,
    searchQuery,
    selectedCategoryId,
    sortOrder,
    hasInitialListings,
    initialListings,
  ]);

  const handleLoadMore = useCallback(async () => {
    if (isLoadingMore || listings.length >= totalListings) return;
    setIsLoadingMore(true);
    const nextPage = page + 1;
    try {
      const params = new URLSearchParams({
        sort: sortOrder,
        page: String(nextPage),
        limit: "24",
      });
      if (activeCatalog) params.set("catalog", activeCatalog);
      if (searchQuery.trim()) params.set("q", searchQuery.trim());
      if (selectedCategoryId) params.set("category_id", String(selectedCategoryId));

      const res = await fetch(`/api/listings?${params.toString()}`);
      if (!res.ok) return;
      const json = await res.json();
      if (Array.isArray(json.listings) && json.listings.length > 0) {
        setListings((prev) => {
          const seen = new Set(prev.map((i) => i.id));
          const merged = [...prev];
          for (const item of json.listings as ListingWithDetails[]) {
            if (!seen.has(item.id)) {
              seen.add(item.id);
              merged.push(item);
            }
          }
          return merged;
        });
        setPage(nextPage);
        setTotalListings(Number(json.pagination?.total ?? totalListings));
      } else {
        setTotalListings(listings.length);
      }
    } catch {
      // Ignore transient network errors
    } finally {
      setIsLoadingMore(false);
    }
  }, [
    isLoadingMore,
    listings.length,
    totalListings,
    page,
    sortOrder,
    activeCatalog,
    searchQuery,
    selectedCategoryId,
  ]);

  // Keep a full unfiltered snapshot for accurate catalog counters when user clears/searches
  const [allListingsSnapshot, setAllListingsSnapshot] = useState<ListingWithDetails[]>(
    initialListings ?? []
  );
  useEffect(() => {
    if (!searchQuery.trim() && selectedCategoryId === null && listings.length > 0) {
      setAllListingsSnapshot(listings);
    }
  }, [listings, searchQuery, selectedCategoryId]);

  useEffect(() => {
    if (usedInitialCatRef.current && categories.length >= 15) {
      usedInitialCatRef.current = false;
      return;
    }

    let cancelled = false;
    async function loadCategories() {
      try {
        const res = await fetch("/api/categories");
        if (!res.ok) return;
        const json = await res.json();
        if (!cancelled && Array.isArray(json.categories) && json.categories.length > 0) {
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
  }, [categories.length]);

  const isStoreListing = useCallback((item: ListingWithDetails) => {
    const plan = item.author?.plan;
    return item.type === "ad" && (plan === "pro" || plan === "max");
  }, []);

  const catalogCounts = useMemo<Record<CatalogKey, number>>(() => {
    if (initialCatalogCounts) {
      return {
        used: initialCatalogCounts.used,
        stores: initialCatalogCounts.stores,
        clinics: initialCatalogCounts.clinics + BISHKEK_CLINICS.length,
        services: initialCatalogCounts.services,
      };
    }
    const base = allListingsSnapshot.length > 0 ? allListingsSnapshot : listings;
    const used = base.filter((i) => i.type === "ad" && !isStoreListing(i)).length;
    const stores = base.filter((i) => isStoreListing(i)).length;
    const doctors = base.filter((i) => i.type === "service" && i.category_id === 9).length;
    const services = base.filter((i) => i.type === "service" && i.category_id !== 9).length;
    return {
      used,
      stores,
      clinics: doctors + BISHKEK_CLINICS.length,
      services,
    };
  }, [initialCatalogCounts, allListingsSnapshot, listings, isStoreListing]);

  const categoryCounts = useMemo<Record<number, number>>(() => {
    if (
      initialCategoryCountsByCatalog &&
      (activeCatalog === "used" ||
        activeCatalog === "stores" ||
        activeCatalog === "services")
    ) {
      return initialCategoryCountsByCatalog[activeCatalog];
    }
    const base = allListingsSnapshot.length > 0 ? allListingsSnapshot : listings;
    const map: Record<number, number> = {};
    for (const item of base) {
      if (activeCatalog === "used" && (item.type !== "ad" || isStoreListing(item))) continue;
      if (activeCatalog === "stores" && !isStoreListing(item)) continue;
      if (activeCatalog === "services" && (item.type !== "service" || item.category_id === 9)) continue;
      map[item.category_id] = (map[item.category_id] ?? 0) + 1;
    }
    return map;
  }, [initialCategoryCountsByCatalog, allListingsSnapshot, listings, activeCatalog, isStoreListing]);

  const feedResult = useMemo(() => {
    // Inside "clinics" with only "hospitals" selected, cards list is replaced by clinic directory
    if (activeCatalog === "clinics" && clinicSubTab === "hospitals") {
      return { listings: [] as ListingWithDetails[], isPersonalized: false };
    }

    const filtered = listings.filter((item) => {
      if (activeCatalog === "used") {
        if (item.type !== "ad" || isStoreListing(item)) return false;
      } else if (activeCatalog === "stores") {
        if (!isStoreListing(item)) return false;
      } else if (activeCatalog === "clinics") {
        if (item.type !== "service" || item.category_id !== 9) return false;
      } else if (activeCatalog === "services") {
        if (item.type !== "service" || item.category_id === 9) return false;
      }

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

    if (sortOrder === "newest" && activeCatalog === null && !searchQuery.trim()) {
      void personalizationVersion;
      return rankListingsForUser(filtered, currentUserId, childProfile);
    }

    return { listings: filtered, isPersonalized: false };
  }, [
    listings,
    activeCatalog,
    clinicSubTab,
    selectedCategoryId,
    isChildFilterActive,
    childProfile,
    searchQuery,
    sortOrder,
    currentUserId,
    personalizationVersion,
    isStoreListing,
  ]);

  const filterSheetCategories = useMemo(() => {
    if (activeCatalog === "used" || activeCatalog === "stores") {
      return categories.filter((c) => c.type === "ad");
    }
    if (activeCatalog === "services") {
      return categories.filter((c) => c.type === "service" && c.id !== 9);
    }
    if (activeCatalog === "clinics") {
      return [];
    }
    return categories;
  }, [categories, activeCatalog]);

  const handleSelectListing = useCallback(
    (item: ListingWithDetails) => {
      recordListingView(item, currentUserId);
      setPersonalizationVersion((v) => v + 1);
      onSelectListing?.(item);
    },
    [currentUserId, onSelectListing]
  );

  const handleSelectCategory = useCallback(
    (categoryId: number | null) => {
      setSelectedCategoryId(categoryId);
      if (categoryId) {
        recordCategoryVisit(categoryId, currentUserId);
        setPersonalizationVersion((v) => v + 1);
      }
    },
    [currentUserId]
  );

  const handleSelectCatalog = useCallback((catalog: CatalogKey) => {
    setHasNavigatedCatalog(true);
    setCatalogDirection(1);
    setActiveCatalog(catalog);
    setSelectedCategoryId(null);
    setClinicSubTab("all");
    if (catalog === "clinics" || catalog === "services") {
      setActiveType("service");
    } else {
      setActiveType("ad");
    }
  }, []);

  const handleBackFromCatalog = useCallback(() => {
    setHasNavigatedCatalog(true);
    setCatalogDirection(-1);
    setActiveCatalog(null);
    setSelectedCategoryId(null);
    setClinicSubTab("all");
  }, []);

  const hideEmptyStateOnClinicsHospitals =
    activeCatalog === "clinics" && clinicSubTab === "hospitals";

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
        onSearchSubmit={() => {
          if (searchQuery.trim().length >= 2) {
            recordSearchQuery(searchQuery.trim(), currentUserId);
            setPersonalizationVersion((v) => v + 1);
          }
        }}
        onOpenFilter={() => setIsFilterOpen(true)}
        onOpenNotifications={() => setIsRadarModalOpen(true)}
        activeCatalogTitle={activeCatalog ? CATALOG_TITLES[activeCatalog] : null}
        onBackFromCatalog={handleBackFromCatalog}
        hasActiveFilters={
          selectedCategoryId !== null || sortOrder !== "newest" || isChildFilterActive
        }
        desktopSearchAddon={
          <>
            <button
              type="button"
              onClick={() => {
                if (!childProfile) {
                  setIsChildModalOpen(true);
                } else {
                  setIsChildFilterActive((prev) => !prev);
                }
              }}
              className={`h-[52px] px-[18px] rounded-full text-[16px] font-medium whitespace-nowrap shrink-0 inline-flex items-center gap-[8px] shadow-[0_2px_10px_rgba(0,30,80,0.04)] transition-colors ${
                isChildFilterActive && childProfile
                  ? "bg-[#007de4] text-white"
                  : "bg-white text-[#323232] hover:bg-[#f4f8ff]"
              }`}
            >
              <UiconBaby
                className={`size-[18px] shrink-0 ${
                  isChildFilterActive && childProfile ? "text-white" : "text-[#007de4]"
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
                className="size-[52px] rounded-full bg-white text-[#007de4] flex items-center justify-center shrink-0 shadow-[0_2px_10px_rgba(0,30,80,0.04)] hover:bg-[#f4f8ff] transition-colors"
              >
                <UiconSliders className="size-[19px]" />
              </button>
            )}
            {searchQuery.trim().length >= 2 && (
              <button
                type="button"
                onClick={() => setIsRadarModalOpen(true)}
                className="h-[52px] px-[18px] rounded-full text-[16px] font-medium whitespace-nowrap shrink-0 inline-flex items-center gap-[7px] bg-[#e8f8ee] text-[#15803d] hover:bg-[#daf3e4] transition-colors"
              >
                <UiconBellRing className="size-[17px] shrink-0" />
                Подписаться на поиск
              </button>
            )}
          </>
        }
      />

      {/* Main Scrollable Content (Unified for Mobile & Desktop) */}
      <main className="mt-[76px] md:mt-[76px] px-[19px] md:px-0 h-[calc(100dvh-76px)] md:h-[calc(100dvh-156px)] overflow-y-auto overflow-x-hidden no-scrollbar pb-[104px] md:pb-[40px]">
        <motion.div
          key={activeCatalog ?? "home"}
          initial={
            hasNavigatedCatalog
              ? { opacity: 0.15, x: catalogDirection >= 0 ? 18 : -18 }
              : false
          }
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.22, ease: IOS_BEZIER }}
          className="w-full max-w-[1920px] mx-auto md:px-[36px] overflow-x-hidden"
        >
          {/* Mobile Smart Filter Chips Row */}
          <div className="flex md:hidden items-center gap-[6px] overflow-x-auto no-scrollbar pb-[10px]">
            <button
              type="button"
              onClick={() => {
                if (!childProfile) {
                  setIsChildModalOpen(true);
                } else {
                  setIsChildFilterActive((prev) => !prev);
                }
              }}
              className={`px-[12px] py-[6px] md:px-[16px] md:py-[9px] rounded-full text-[14px] md:text-[16px] font-medium whitespace-nowrap shrink-0 inline-flex items-center gap-[5px] md:gap-[7px] transition-colors ${
                isChildFilterActive && childProfile
                  ? "bg-[#007de4] text-white shadow-[0_2px_10px_rgba(0,125,228,0.28)]"
                  : "bg-white text-[#323232] shadow-[0_2px_8px_rgba(0,30,80,0.03)] hover:bg-[#f4f8ff]"
              }`}
            >
              <UiconBaby
                className={`size-[15px] md:size-[17px] shrink-0 ${
                  isChildFilterActive && childProfile ? "text-white" : "text-[#007de4]"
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
                className="size-[32px] md:size-[40px] rounded-full bg-white text-[#007de4] flex items-center justify-center shrink-0 shadow-[0_2px_8px_rgba(0,30,80,0.03)] hover:bg-[#f4f8ff]"
              >
                <UiconSliders className="size-[14px] md:size-[16px]" />
              </button>
            )}
            {searchQuery.trim().length >= 2 && (
              <button
                type="button"
                onClick={() => setIsRadarModalOpen(true)}
                className="px-[12px] py-[6px] md:px-[16px] md:py-[9px] rounded-full text-[14px] md:text-[16px] font-medium whitespace-nowrap shrink-0 inline-flex items-center gap-[5px] md:gap-[7px] bg-[#e8f8ee] text-[#15803d] hover:bg-[#daf3e4] transition-colors"
              >
                <UiconBellRing className="size-[14px] md:size-[16px] shrink-0" />
                Подписаться на поиск
              </button>
            )}
          </div>

          {/* 4 Catalog Tiles & Subcategories (2×2 Mobile, 4×1 Desktop) */}
          <MobileCatalogSection
            activeCatalog={activeCatalog}
            onSelectCatalog={handleSelectCatalog}
            selectedCategoryId={selectedCategoryId}
            onSelectCategory={handleSelectCategory}
            clinicSubTab={clinicSubTab}
            onSelectClinicSubTab={setClinicSubTab}
            counts={catalogCounts}
            categoryCounts={categoryCounts}
            searchQuery={searchQuery}
            clinics={BISHKEK_CLINICS}
          />

          {/* Feed Heading */}
          {!hideEmptyStateOnClinicsHospitals && (
            <div className="flex items-center justify-between gap-[8px] px-[2px] mb-[10px] md:mb-[16px]">
              <h2 className="text-[16px] md:text-[22px] font-semibold text-[#323232] inline-flex items-center gap-[6px] md:gap-[8px]">
                {searchQuery.trim() ? (
                  <>Найдено: {isChildFilterActive ? feedResult.listings.length : totalListings}</>
                ) : activeCatalog === "clinics" ? (
                  <>Педиатры и врачи</>
                ) : activeCatalog !== null ? (
                  <>Объявления в разделе</>
                ) : feedResult.isPersonalized ? (
                  <>
                    <UiconSparkles className="size-[16px] md:size-[20px] text-[#007de4]" />
                    Подобрано для вас
                  </>
                ) : (
                  <>Недавние объявления</>
                )}
              </h2>
              {activeCatalog === null && !searchQuery.trim() ? (
                <span className="text-[14px] md:text-[16px] font-medium text-[#8a94a6]">
                  {catalogCounts.used + catalogCounts.stores + catalogCounts.services + (initialCatalogCounts?.clinics ?? 0)}
                </span>
              ) : activeCatalog !== null && !searchQuery.trim() && !isChildFilterActive ? (
                <span className="text-[14px] md:text-[16px] font-medium text-[#8a94a6]">
                  {totalListings}
                </span>
              ) : null}
            </div>
          )}

          {isLoading ? (
            <BoardSkeleton />
          ) : (
            <>
              {feedResult.listings.length > 0 && (
                <>
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-[7px] md:gap-[20px]">
                    {feedResult.listings.map((item, idx) => (
                      <ListingCard
                        key={item.id}
                        listing={item}
                        index={idx}
                        onSelect={handleSelectListing}
                      />
                    ))}
                  </div>
                  {(activeCatalog !== null ||
                    searchQuery.trim().length > 0 ||
                    selectedCategoryId !== null) &&
                    listings.length < totalListings && (
                      <div className="flex justify-center mt-[20px] md:mt-[28px]">
                        <button
                          type="button"
                          onClick={handleLoadMore}
                          disabled={isLoadingMore}
                          className="h-[46px] md:h-[50px] px-[28px] rounded-full bg-white text-[#007de4] text-[15px] md:text-[16px] font-semibold shadow-[0_2px_12px_rgba(0,30,80,0.06)] hover:bg-[#f4f8ff] active:scale-[0.98] transition-all disabled:opacity-60"
                        >
                          {isLoadingMore
                            ? "Загрузка..."
                            : `Показать ещё (${totalListings - listings.length})`}
                        </button>
                      </div>
                    )}
                </>
              )}

              {feedResult.listings.length === 0 && !hideEmptyStateOnClinicsHospitals && (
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
                      {activeCatalog === "stores"
                        ? "Скоро здесь появятся магазины для детей и мам Бишкека — включите радар, чтобы не пропустить"
                        : activeType === "ad"
                          ? "Включите радар — и мы сообщим, как только появится нужное"
                          : "Здесь появятся проверенные услуги"}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsRadarModalOpen(true)}
                    className="h-[44px] px-[20px] rounded-full bg-[#007de4] text-white text-[14.5px] font-medium inline-flex items-center justify-center gap-[7px] shadow-[0_4px_14px_rgba(0,125,228,0.24)] active:scale-95 transition-transform"
                  >
                    <UiconBellRing className="size-[16px]" />
                    Включить радар на этот запрос
                  </button>
                </div>
              )}
            </>
          )}
          {seoFooter}
        </motion.div>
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
                  className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[430px] md:bottom-auto md:top-1/2 md:-translate-y-1/2 md:max-w-[440px] md:rounded-[28px] bg-white rounded-t-[28px] p-[20px] z-[100] shadow-2xl touch-none max-h-[85dvh] overflow-y-auto"
                >
                  <div className="w-[36px] h-[4px] bg-[#e2e8f0] rounded-full mx-auto mb-[16px]" />
                  <div className="flex items-center justify-between mb-[16px]">
                    <h2 className="text-[20px] font-semibold text-[#323232]">Фильтры</h2>
                    <button
                      type="button"
                      onClick={() => setIsFilterOpen(false)}
                      className="size-[32px] rounded-full bg-[#f0f4fa] flex items-center justify-center text-[#323232]"
                    >
                      <UiconCross className="size-[18px]" />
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

                    {filterSheetCategories.length > 0 && (
                      <div>
                        <p className="text-[14px] font-medium text-[#8a94a6] mb-[8px]">
                          Категория
                        </p>
                        <div className="flex flex-wrap gap-[8px]">
                          <button
                            type="button"
                            onClick={() => handleSelectCategory(null)}
                            className={`px-[12px] py-[7px] rounded-full text-[14px] font-medium ${
                              selectedCategoryId === null
                                ? "bg-[#007de4] text-white"
                                : "bg-[#f0f4fa] text-[#323232]"
                            }`}
                          >
                            Все
                          </button>
                          {filterSheetCategories.map((cat) => (
                            <button
                              key={cat.id}
                              type="button"
                              onClick={() => handleSelectCategory(cat.id)}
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
                        <UiconBaby className="size-[16px]" />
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
                        <UiconBellRing className="size-[16px]" />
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
