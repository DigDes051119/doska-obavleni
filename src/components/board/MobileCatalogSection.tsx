"use client";

import { AnimatePresence, motion } from "framer-motion";
import { UiconMarker, UiconPhone } from "@/components/ui/Uicons";
import { IOS_BEZIER, IOS_SPRING, IOS_TAP } from "@/lib/motion";
import { SEO_CATEGORIES } from "@/lib/seo";
import type { BishkekClinic } from "@/lib/bishkek-clinics";

export type CatalogKey = "used" | "stores" | "clinics" | "services";
export type ClinicSubTab = "all" | "doctors" | "hospitals";

export const CATALOG_TITLES: Record<CatalogKey, string> = {
  used: "Детские б/у вещи",
  stores: "Детские магазины",
  clinics: "Детские больницы и клиники",
  services: "Специалисты и услуги",
};

interface MobileCatalogSectionProps {
  activeCatalog: CatalogKey | null;
  onSelectCatalog: (catalog: CatalogKey) => void;
  selectedCategoryId: number | null;
  onSelectCategory: (categoryId: number | null) => void;
  clinicSubTab: ClinicSubTab;
  onSelectClinicSubTab: (tab: ClinicSubTab) => void;
  counts: Record<CatalogKey, number>;
  categoryCounts: Record<number, number>;
  searchQuery: string;
  clinics: BishkekClinic[];
  direction?: number;
}

function pluralize(count: number, one: string, few: string, many: string): string {
  const mod100 = Math.abs(count) % 100;
  const mod10 = mod100 % 10;
  if (mod100 > 10 && mod100 < 20) return many;
  if (mod10 > 1 && mod10 < 5) return few;
  if (mod10 === 1) return one;
  return many;
}

const TILES: {
  key: CatalogKey;
  title: string;
  image: string;
  formatCount: (n: number) => string;
}[] = [
  {
    key: "used",
    title: "Детские б/у вещи",
    image: "/illustrations/cat-used.jpg",
    formatCount: (n) => `${n} ${pluralize(n, "вещь", "вещи", "вещей")}`,
  },
  {
    key: "stores",
    title: "Детские магазины",
    image: "/illustrations/cat-stores.jpg",
    formatCount: (n) => `${n} ${pluralize(n, "товар", "товара", "товаров")}`,
  },
  {
    key: "clinics",
    title: "Детские больницы и клиники",
    image: "/illustrations/cat-clinics.jpg",
    formatCount: (n) => `${n} ${pluralize(n, "запись", "записи", "записей")}`,
  },
  {
    key: "services",
    title: "Специалисты и услуги",
    image: "/illustrations/cat-services.jpg",
    formatCount: (n) => `${n} ${pluralize(n, "услуга", "услуги", "услуг")}`,
  },
];

export function MobileCatalogSection({
  activeCatalog,
  onSelectCatalog,
  selectedCategoryId,
  onSelectCategory,
  clinicSubTab,
  onSelectClinicSubTab,
  counts,
  categoryCounts,
  searchQuery,
  clinics,
  direction = 1,
}: MobileCatalogSectionProps) {
  const trimmedQuery = searchQuery.trim().toLowerCase();

  if (activeCatalog === null && trimmedQuery.length > 0) {
    return null;
  }

  const adCategories = SEO_CATEGORIES.filter((c) => c.type === "ad");
  const serviceCategories = SEO_CATEGORIES.filter((c) => c.type === "service" && c.id !== 9);

  const filteredClinics = clinics.filter((clinic) => {
    if (!trimmedQuery) return true;
    return (
      clinic.name.toLowerCase().includes(trimmedQuery) ||
      clinic.address.toLowerCase().includes(trimmedQuery) ||
      clinic.tags.some((t) => t.toLowerCase().includes(trimmedQuery))
    );
  });

  const showClinicsList =
    activeCatalog === "clinics" &&
    (clinicSubTab === "all" || clinicSubTab === "hospitals") &&
    filteredClinics.length > 0;

  const isForward = direction >= 0;

  return (
    <AnimatePresence mode="wait" initial={false}>
      {activeCatalog === null ? (
        <motion.section
          key="catalog-home"
          aria-label="Каталоги Kido Desk"
          initial={{ opacity: 0, x: isForward ? 20 : -20 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: isForward ? -16 : 16 }}
          transition={{ duration: 0.24, ease: IOS_BEZIER }}
          className="mb-[16px] md:mb-[24px]"
        >
          <div className="grid grid-cols-2 md:grid-cols-4 gap-[9px] md:gap-[16px]">
            {TILES.map((tile) => (
              <motion.button
                key={tile.key}
                type="button"
                whileTap={IOS_TAP}
                onClick={() => onSelectCatalog(tile.key)}
                className="h-[104px] md:h-[136px] rounded-[22px] md:rounded-[26px] bg-white p-[12px] md:p-[20px] relative overflow-hidden shadow-[0_2px_12px_rgba(0,30,80,0.04)] md:hover:-translate-y-[2px] md:hover:shadow-[0_10px_28px_rgba(0,30,80,0.08)] transition-shadow text-left flex flex-col justify-between"
              >
                <span className="max-w-[66%] md:max-w-[62%] text-[14.5px] md:text-[18px] font-semibold text-[#323232] leading-[1.18] md:leading-[1.22] relative z-10">
                  {tile.title}
                </span>
                <span className="text-[14px] md:text-[16px] font-medium text-[#8a94a6] relative z-10">
                  {tile.formatCount(counts[tile.key])}
                </span>
                <img
                  src={tile.image}
                  alt=""
                  className="absolute right-[0px] bottom-[-2px] md:right-[4px] md:bottom-[-6px] size-[80px] md:size-[132px] lg:size-[144px] object-contain pointer-events-none select-none mix-blend-multiply"
                />
              </motion.button>
            ))}
          </div>
        </motion.section>
      ) : (
        <motion.section
          key={`catalog-${activeCatalog}`}
          aria-label={CATALOG_TITLES[activeCatalog]}
          initial={{ opacity: 0, x: isForward ? 20 : -20 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: isForward ? -16 : 16 }}
          transition={{ duration: 0.24, ease: IOS_BEZIER }}
          className="mb-[14px] md:mb-[24px] space-y-[10px] md:space-y-[16px]"
        >
          <div className="flex items-baseline justify-between gap-[8px] px-[2px]">
            <h2 className="text-[18px] md:text-[24px] font-semibold text-[#323232] leading-tight">
              {CATALOG_TITLES[activeCatalog]}
            </h2>
            <span className="text-[14px] md:text-[16px] font-medium text-[#8a94a6] shrink-0">
              {counts[activeCatalog]}
            </span>
          </div>

          {/* Horizontal Subcategories Strip (wraps cleanly on desktop) */}
          <div className="w-full max-w-full flex items-center gap-[6px] md:gap-[10px] overflow-x-auto md:flex-wrap no-scrollbar pb-[2px]">
            {activeCatalog === "clinics" ? (
              <>
                {(
                  [
                    { id: "all" as const, label: "Все" },
                    { id: "doctors" as const, label: "Педиатры и врачи" },
                    { id: "hospitals" as const, label: "Больницы и клиники" },
                  ] as const
                ).map((tab) => {
                  const isActive = clinicSubTab === tab.id;
                  return (
                    <motion.button
                      key={tab.id}
                      type="button"
                      whileTap={IOS_TAP}
                      onClick={() => onSelectClinicSubTab(tab.id)}
                      className={`relative px-[13px] py-[7px] md:px-[18px] md:py-[10px] rounded-full text-[14px] md:text-[16px] font-medium whitespace-nowrap shrink-0 transition-colors z-10 ${
                        isActive
                          ? "text-white"
                          : "bg-white text-[#323232] shadow-[0_2px_8px_rgba(0,30,80,0.03)] hover:bg-[#f4f8ff]"
                      }`}
                    >
                      {isActive && (
                        <motion.span
                          layoutId="catalog-subtab-pill"
                          transition={IOS_SPRING}
                          className="absolute inset-0 rounded-full bg-[#007de4] shadow-[0_2px_10px_rgba(0,125,228,0.24)] -z-10"
                        />
                      )}
                      {tab.label}
                    </motion.button>
                  );
                })}
              </>
            ) : (
              <>
                <motion.button
                  type="button"
                  whileTap={IOS_TAP}
                  onClick={() => onSelectCategory(null)}
                  className={`relative px-[13px] py-[7px] md:px-[18px] md:py-[10px] rounded-full text-[14px] md:text-[16px] font-medium whitespace-nowrap shrink-0 transition-colors z-10 ${
                    selectedCategoryId === null
                      ? "text-white"
                      : "bg-white text-[#323232] shadow-[0_2px_8px_rgba(0,30,80,0.03)] hover:bg-[#f4f8ff]"
                  }`}
                >
                  {selectedCategoryId === null && (
                    <motion.span
                      layoutId="catalog-subtab-pill"
                      transition={IOS_SPRING}
                      className="absolute inset-0 rounded-full bg-[#007de4] shadow-[0_2px_10px_rgba(0,125,228,0.24)] -z-10"
                    />
                  )}
                  Все
                </motion.button>
                {(activeCatalog === "services" ? serviceCategories : adCategories).map((cat) => {
                  const isSelected = selectedCategoryId === cat.id;
                  const catCount = categoryCounts[cat.id] ?? 0;
                  return (
                    <motion.button
                      key={cat.id}
                      type="button"
                      whileTap={IOS_TAP}
                      onClick={() => onSelectCategory(isSelected ? null : cat.id)}
                      className={`relative px-[13px] py-[7px] md:px-[18px] md:py-[10px] rounded-full text-[14px] md:text-[16px] font-medium whitespace-nowrap shrink-0 inline-flex items-center gap-[5px] md:gap-[7px] transition-colors z-10 ${
                        isSelected
                          ? "text-white"
                          : "bg-white text-[#323232] shadow-[0_2px_8px_rgba(0,30,80,0.03)] hover:bg-[#f4f8ff]"
                      }`}
                    >
                      {isSelected && (
                        <motion.span
                          layoutId="catalog-subtab-pill"
                          transition={IOS_SPRING}
                          className="absolute inset-0 rounded-full bg-[#007de4] shadow-[0_2px_10px_rgba(0,125,228,0.24)] -z-10"
                        />
                      )}
                      <span>{cat.name}</span>
                      {catCount > 0 && (
                        <span
                          className={`text-[12px] md:text-[16px] ${
                            isSelected ? "text-white/85" : "text-[#8a94a6]"
                          }`}
                        >
                          {catCount}
                        </span>
                      )}
                    </motion.button>
                  );
                })}
              </>
            )}
          </div>

          {/* Store Partner Promo CTA */}
          {activeCatalog === "stores" && (
            <motion.a
              whileTap={IOS_TAP}
              href="https://wa.me/996778051119?text=%D0%97%D0%B4%D1%80%D0%B0%D0%B2%D1%81%D1%82%D0%B2%D1%83%D0%B9%D1%82%D0%B5!%20%D0%A5%D0%BE%D1%82%D0%B8%D0%BC%20%D1%80%D0%B0%D0%B7%D0%BC%D0%B5%D1%81%D1%82%D0%B8%D1%82%D1%8C%20%D0%B4%D0%B5%D1%82%D1%81%D0%BA%D0%B8%D0%B9%20%D0%BC%D0%B0%D0%B3%D0%B0%D0%B7%D0%B8%D0%BD%20%D0%BD%D0%B0%20Kido%20Desk"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between gap-[10px] md:gap-[16px] rounded-[20px] md:rounded-[24px] bg-gradient-to-r from-[#007de4] to-[#2e9bff] px-[14px] py-[12px] md:px-[24px] md:py-[18px] text-white shadow-[0_4px_14px_rgba(0,125,228,0.22)]"
            >
              <div className="min-w-0">
                <p className="text-[14px] md:text-[18px] font-semibold leading-[1.25]">
                  Вы детский магазин?
                </p>
                <p className="text-[12.5px] md:text-[16px] text-white/90 leading-[1.3] mt-[2px]">
                  Разместите витрину на Max — 2 месяца бесплатно
                </p>
              </div>
              <span className="px-[12px] py-[7px] md:px-[20px] md:py-[10px] rounded-full bg-white text-[#007de4] text-[13px] md:text-[16px] font-semibold whitespace-nowrap shrink-0 hover:bg-[#f4f8ff] transition-colors">
                Подключить
              </span>
            </motion.a>
          )}

          {/* Bishkek Pediatric Hospitals & Clinics Directory */}
          {showClinicsList && (
            <div className="space-y-[8px] md:space-y-[12px] pt-[2px]">
              <div className="flex items-center justify-between px-[2px]">
                <p className="text-[14px] md:text-[20px] font-semibold text-[#323232]">
                  Больницы и клиники Бишкека
                </p>
                <span className="text-[12.5px] md:text-[16px] text-[#8a94a6]">
                  {filteredClinics.length}
                </span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-[8px] md:gap-[16px]">
                {filteredClinics.map((clinic, idx) => (
                  <motion.div
                    key={clinic.id}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                      duration: 0.24,
                      delay: Math.min(idx, 6) * 0.025,
                      ease: IOS_BEZIER,
                    }}
                    className="bg-white rounded-[20px] md:rounded-[24px] p-[13px] md:p-[18px] shadow-[0_2px_10px_rgba(0,30,80,0.03)] flex flex-col justify-between gap-[8px] md:gap-[12px]"
                  >
                    <div className="space-y-[8px] md:space-y-[10px]">
                      <div className="space-y-[4px]">
                        <div className="flex items-start justify-between gap-[8px]">
                          <p className="text-[14.5px] md:text-[18px] font-semibold text-[#323232] leading-[1.25]">
                            {clinic.name}
                          </p>
                          <span
                            className={`px-[8px] py-[2px] md:px-[10px] md:py-[3px] rounded-full text-[11.5px] md:text-[16px] font-medium shrink-0 ${
                              clinic.kind === "hospital"
                                ? "bg-[#ffe8ed] text-[#e11d48]"
                                : "bg-[#deeaff] text-[#007de4]"
                            }`}
                          >
                            {clinic.kind === "hospital" ? "Больница" : "Клиника"}
                          </span>
                        </div>
                        <p className="text-[12.5px] md:text-[16px] text-[#8a94a6] leading-[1.3]">
                          {clinic.address} · {clinic.hours}
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-[5px] md:gap-[6px]">
                        {clinic.tags.map((tag) => (
                          <span
                            key={tag}
                            className="px-[8px] py-[3px] md:px-[10px] md:py-[4px] rounded-full bg-[#f4f7fc] text-[12px] md:text-[16px] font-medium text-[#526074]"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    </div>
                    <div className="flex items-center gap-[8px] pt-[2px]">
                      <a
                        href={`tel:${clinic.phone.replace(/\s+/g, "")}`}
                        className="flex-1 h-[36px] md:h-[42px] rounded-full bg-[#deeaff] text-[#007de4] text-[13px] md:text-[16px] font-semibold inline-flex items-center justify-center gap-[6px] hover:bg-[#cfe2ff] active:scale-[0.98] transition-all"
                      >
                        <UiconPhone className="size-[14px] md:size-[16px]" />
                        Позвонить
                      </a>
                      <a
                        href={`https://2gis.kg/bishkek/search/${encodeURIComponent(clinic.mapQuery)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex-1 h-[36px] md:h-[42px] rounded-full bg-[#f0f4fa] text-[#323232] text-[13px] md:text-[16px] font-semibold inline-flex items-center justify-center gap-[6px] hover:bg-[#e5ecf6] active:scale-[0.98] transition-all"
                      >
                        <UiconMarker className="size-[14px] md:size-[16px]" />
                        2GIS
                      </a>
                    </div>
                  </motion.div>
                ))}
              </div>
            </div>
          )}
        </motion.section>
      )}
    </AnimatePresence>
  );
}
