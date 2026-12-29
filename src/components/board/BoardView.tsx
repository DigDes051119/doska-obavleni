"use client";

import { useState, useEffect, useMemo, useRef, useCallback, type ReactNode } from "react";
import Link from "next/link";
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
import { SEO_CATEGORIES } from "@/lib/seo";
import { BISHKEK_CLINICS } from "@/lib/bishkek-clinics";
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
  const [activeCatalog, setActiveCatalog] = useState<CatalogKey | null>(null);
  const [clinicSubTab, setClinicSubTab] = useState<ClinicSubTab>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [selectedCategoryId, setSelectedCategoryId] = useState<number | null>(null);
  const [sortOrder, setSortOrder] = useState<"newest" | "price_asc" | "price_desc">("newest");
  const [isMobileViewport, setIsMobileViewport] = useState(false);

  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [childProfile, setChildProfile] = useState<ChildProfile | null>(null);
  const [isChildFilterActive, setIsChildFilterActive] = useState(false);
  const [isChildModalOpen, setIsChildModalOpen] = useState(false);
  const [isRadarModalOpen, setIsRadarModalOpen] = useState(false);
  const [personalizationVersion, setPersonalizationVersion] = useState(0);

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 767px)");
    const update = () => setIsMobileViewport(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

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

    // Sync profile ID & child profile from server if signed in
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

  // Load all active listings (both ads and services) so mobile mixed feed & all 4 catalogs are populated
  useEffect(() => {
    if (
      usedInitialDataRef.current &&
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
        const params = new URLSearchParams({ sort: sortOrder, limit: "50" });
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
  }, [searchQuery, selectedCategoryId, sortOrder]);

  // Also keep a full unfiltered snapshot for accurate 2×2 catalog counters when user clears/searches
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
  }, [allListingsSnapshot, listings, isStoreListing]);

  const categoryCounts = useMemo<Record<number, number>>(() => {
    const base = allListingsSnapshot.length > 0 ? allListingsSnapshot : listings;
    const map: Record<number, number> = {};
    for (const item of base) {
      if (activeCatalog === "used" && (item.type !== "ad" || isStoreListing(item))) continue;
      if (activeCatalog === "stores" && !isStoreListing(item)) continue;
      if (activeCatalog === "services" && (item.type !== "service" || item.category_id === 9)) continue;
      map[item.category_id] = (map[item.category_id] ?? 0) + 1;
    }
    return map;
  }, [allListingsSnapshot, listings, activeCatalog, isStoreListing]);

  const desktopVisibleListings = useMemo(() => {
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

  const mobileFeedResult = useMemo(() => {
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
      // Touch personalizationVersion so ranking refreshes after recording signals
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

  const displayedListings = isMobileViewport
    ? mobileFeedResult.listings
    : desktopVisibleListings;

  const filterSheetCategories = useMemo(() => {
    if (!isMobileViewport) {
      return categories.filter((c) => c.type === activeType);
    }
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
  }, [isMobileViewport, categories, activeCatalog, activeType]);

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
    setActiveCatalog(null);
    setSelectedCategoryId(null);
    setClinicSubTab("all");
  }, []);

  const hideEmptyStateOnClinicsHospitals =
    isMobileViewport && activeCatalog === "clinics" && clinicSubTab === "hospitals";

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
        isSearchOpen={isSearchOpen}
        onToggleSearch={() => setIsSearchOpen((prev) => !prev)}
        onOpenFilter={() => setIsFilterOpen(true)}
        onOpenNotifications={() => setIsRadarModalOpen(true)}
        activeCatalogTitle={activeCatalog ? CATALOG_TITLES[activeCatalog] : null}
        onBackFromCatalog={handleBackFromCatalog}
        hasActiveFilters={
          selectedCategoryId !== null || sortOrder !== "newest" || isChildFilterActive
        }
      />

      {/* Desktop Fixed Horizontal Category Pills under TopHeader (unchanged) */}
      <nav
        aria-label="Разделы Kido Desk в Бишкеке"
        className="hidden md:block fixed top-[154px] left-0 right-0 z-20 bg-[#e9f0fb] pt-[8px] pb-[12px]"
      >
        <div className="max-w-[1920px] mx-auto px-[36px] flex items-center gap-[10px] overflow-x-auto no-scrollbar">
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
              className={`px-[16px] py-[9px] rounded-full text-[14px] font-medium whitespace-nowrap shrink-0 inline-flex items-center gap-[5px] transition-colors ${
                isChildFilterActive && childProfile
                  ? "bg-[#007de4] text-white shadow-[0_2px_10px_rgba(0,125,228,0.28)]"
                  : "bg-white text-[#323232] shadow-[0_2px_8px_rgba(0,30,80,0.03)] hover:bg-[#f4f8ff]"
              }`}
            >
              <UiconBaby
                className={`size-[16px] shrink-0 ${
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
                className="size-[36px] rounded-full bg-white text-[#007de4] flex items-center justify-center shrink-0 shadow-[0_2px_8px_rgba(0,30,80,0.03)] hover:bg-[#f4f8ff]"
              >
                <UiconSliders className="size-[15px]" />
              </button>
            )}
          </div>

          {/* Search Radar Quick Pill */}
          {searchQuery.trim().length >= 2 && (
            <button
              type="button"
              onClick={() => setIsRadarModalOpen(true)}
              className="px-[16px] py-[9px] rounded-full text-[14px] font-medium whitespace-nowrap shrink-0 inline-flex items-center gap-[5px] bg-[#e8f8ee] text-[#15803d] hover:bg-[#daf3e4] transition-colors"
            >
              <UiconBellRing className="size-[15px] shrink-0" />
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
                    handleSelectCategory(null);
                  } else {
                    setActiveType(cat.type);
                    handleSelectCategory(cat.id);
                  }
                }}
                className={`px-[16px] py-[9px] rounded-full text-[14px] font-medium whitespace-nowrap shrink-0 transition-colors ${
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

      {/* Main Scrollable Content */}
      <main className="mt-[76px] md:mt-[132px] px-[19px] md:px-0 h-[calc(100dvh-76px)] md:h-[calc(100dvh-212px)] overflow-y-auto overflow-x-hidden no-scrollbar pb-[104px] md:pb-[40px]">
        <div className="w-full max-w-[1920px] mx-auto md:px-[36px] overflow-x-hidden">
          {/* Mobile Smart Filter Chips Row */}
          <div className="md:hidden flex items-center gap-[6px] overflow-x-auto no-scrollbar pb-[10px]">
            <button
              type="button"
              onClick={() => {
                if (!childProfile) {
                  setIsChildModalOpen(true);
                } else {
                  setIsChildFilterActive((prev) => !prev);
                }
              }}
              className={`px-[12px] py-[6px] rounded-full text-[14px] font-medium whitespace-nowrap shrink-0 inline-flex items-center gap-[5px] transition-colors ${
                isChildFilterActive && childProfile
                  ? "bg-[#007de4] text-white shadow-[0_2px_10px_rgba(0,125,228,0.28)]"
                  : "bg-white text-[#323232] shadow-[0_2px_8px_rgba(0,30,80,0.03)]"
              }`}
            >
              <UiconBaby
                className={`size-[15px] shrink-0 ${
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
                className="size-[32px] rounded-full bg-white text-[#007de4] flex items-center justify-center shrink-0 shadow-[0_2px_8px_rgba(0,30,80,0.03)]"
              >
                <UiconSliders className="size-[14px]" />
              </button>
            )}
            {searchQuery.trim().length >= 2 && (
              <button
                type="button"
                onClick={() => setIsRadarModalOpen(true)}
                className="px-[12px] py-[6px] rounded-full text-[14px] font-medium whitespace-nowrap shrink-0 inline-flex items-center gap-[5px] bg-[#e8f8ee] text-[#15803d]"
              >
                <UiconBellRing className="size-[14px] shrink-0" />
                Подписаться на поиск
              </button>
            )}
          </div>

          {/* Mobile Lalafo-style 2×2 Catalogs & Subcategories */}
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

          {/* Mobile Feed Heading */}
          {!hideEmptyStateOnClinicsHospitals && (
            <div className="md:hidden flex items-center justify-between gap-[8px] px-[2px] mb-[10px]">
              <h2 className="text-[16px] font-semibold text-[#323232] inline-flex items-center gap-[6px]">
                {searchQuery.trim() ? (
                  <>Найдено: {mobileFeedResult.listings.length}</>
                ) : activeCatalog === "clinics" ? (
                  <>Педиатры и врачи</>
                ) : activeCatalog !== null ? (
                  <>Объявления в разделе</>
                ) : mobileFeedResult.isPersonalized ? (
                  <>
                    <UiconSparkles className="size-[16px] text-[#007de4]" />
                    Подобрано для вас
                  </>
                ) : (
                  <>Недавние объявления</>
                )}
              </h2>
              {activeCatalog === null && !searchQuery.trim() && (
                <span className="text-[12.5px] font-medium text-[#8a94a6]">
                  {mobileFeedResult.listings.length}
                </span>
              )}
            </div>
          )}

          {isLoading ? (
            <BoardSkeleton />
          ) : (
            <>
              {displayedListings.length > 0 && (
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-[7px] md:gap-[20px]">
                  {displayedListings.map((item, idx) => (
                    <ListingCard
                      key={item.id}
                      listing={item}
                      index={idx}
                      onSelect={handleSelectListing}
                    />
                  ))}
                </div>
              )}

              {displayedListings.length === 0 && !hideEmptyStateOnClinicsHospitals && (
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
                        ? "Скоро здесь появятся детские магазины Бишкека — включите радар, чтобы не пропустить"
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
