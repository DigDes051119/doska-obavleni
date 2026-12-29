"use client";

import type { ReactNode } from "react";
import { motion } from "framer-motion";
import {
  UiconArrowLeft,
  UiconBell,
  UiconCross,
  UiconSearch,
  UiconSliders,
} from "@/components/ui/Uicons";
import type { ListingType } from "@/types/database";

interface TopHeaderProps {
  activeType?: ListingType;
  onTypeChange?: (type: ListingType) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onSearchSubmit?: () => void;
  isSearchOpen?: boolean;
  onToggleSearch?: () => void;
  onOpenFilter: () => void;
  hasActiveFilters?: boolean;
  desktopOnly?: boolean;
  activeCatalogTitle?: string | null;
  onBackFromCatalog?: () => void;
  onOpenNotifications?: () => void;
  desktopSearchAddon?: ReactNode;
}

export function TopHeader({
  searchQuery,
  onSearchChange,
  onSearchSubmit,
  onOpenFilter,
  hasActiveFilters = false,
  desktopOnly = false,
  activeCatalogTitle = null,
  onBackFromCatalog,
  onOpenNotifications,
  desktopSearchAddon,
}: TopHeaderProps) {
  const isInsideCatalog = Boolean(activeCatalogTitle && onBackFromCatalog);

  return (
    <header
      className={`${
        desktopOnly ? "hidden md:block " : ""
      }fixed top-0 left-1/2 -translate-x-1/2 w-full max-w-[430px] md:top-[80px] md:left-0 md:right-0 md:translate-x-0 md:w-auto md:max-w-none z-30 px-[19px] md:px-0 pt-[16px] md:pt-[12px] pb-[10px] md:pb-[10px] bg-[#e9f0fb]/90 backdrop-blur-md`}
    >
      {/* Mobile Header (Lalafo-style: Filter/Back | Search Bar | Notifications/Filter) */}
      <div className="flex md:hidden items-center gap-[8px]">
        <motion.button
          type="button"
          whileTap={{ scale: 0.92 }}
          onClick={isInsideCatalog ? onBackFromCatalog : onOpenFilter}
          aria-label={isInsideCatalog ? "Назад к каталогам" : "Фильтр"}
          className="relative size-[45px] shrink-0 rounded-full bg-white flex items-center justify-center text-[#323232] shadow-[0_2px_10px_rgba(0,30,80,0.05)]"
        >
          {isInsideCatalog ? (
            <UiconArrowLeft className="size-[20px] text-[#323232]" />
          ) : (
            <>
              <UiconSliders className="size-[19px] text-[#323232]" />
              {hasActiveFilters && (
                <span className="absolute top-[10px] right-[10px] size-[7px] rounded-full bg-[#007de4]" />
              )}
            </>
          )}
        </motion.button>

        {/* Always-visible Search Input */}
        <div className="flex-1 min-w-0 h-[45px] bg-white rounded-full px-[14px] flex items-center gap-[8px] shadow-[0_2px_10px_rgba(0,30,80,0.05)]">
          <UiconSearch className="size-[17px] text-[#8a94a6] shrink-0" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                onSearchSubmit?.();
              }
            }}
            placeholder={
              activeCatalogTitle
                ? `Поиск в «${activeCatalogTitle}»...`
                : "Поиск в Kido Desk..."
            }
            className="w-full min-w-0 bg-transparent text-[15px] text-[#323232] placeholder:text-[#8a94a6] focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange("")}
              aria-label="Очистить поиск"
              className="text-[#8a94a6] hover:text-[#323232] shrink-0 p-[2px]"
            >
              <UiconCross className="size-[16px]" />
            </button>
          )}
        </div>

        <motion.button
          type="button"
          whileTap={{ scale: 0.92 }}
          onClick={
            isInsideCatalog
              ? onOpenFilter
              : (onOpenNotifications ?? onOpenFilter)
          }
          aria-label={isInsideCatalog ? "Фильтр" : "Уведомления и радар"}
          className="relative size-[45px] shrink-0 rounded-full bg-white flex items-center justify-center text-[#323232] shadow-[0_2px_10px_rgba(0,30,80,0.05)]"
        >
          {isInsideCatalog ? (
            <>
              <UiconSliders className="size-[19px] text-[#323232]" />
              {hasActiveFilters && (
                <span className="absolute top-[10px] right-[10px] size-[7px] rounded-full bg-[#007de4]" />
              )}
            </>
          ) : (
            <UiconBell className="size-[20px] text-[#323232]" />
          )}
        </motion.button>
      </div>

      {/* Desktop Header (Unified Lalafo-style: Optional Back | Search Bar | Filters | Bell) */}
      <div className="hidden md:flex max-w-[1920px] mx-auto px-[36px] items-center gap-[12px]">
        {isInsideCatalog && (
          <motion.button
            type="button"
            whileTap={{ scale: 0.95 }}
            onClick={onBackFromCatalog}
            className="h-[52px] px-[20px] rounded-full bg-white text-[#323232] hover:bg-[#f4f8ff] shadow-[0_2px_10px_rgba(0,30,80,0.04)] flex items-center gap-[8px] text-[16px] font-medium whitespace-nowrap shrink-0 transition-colors"
          >
            <UiconArrowLeft className="size-[18px] text-[#323232]" />
            <span>Все каталоги</span>
          </motion.button>
        )}

        {/* Desktop Inline Search Bar */}
        <div className="flex-1 min-w-0 h-[52px] bg-white rounded-full px-[20px] flex items-center gap-[10px] shadow-[0_2px_10px_rgba(0,30,80,0.04)]">
          <UiconSearch className="size-[18px] text-[#8a94a6] shrink-0" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                onSearchSubmit?.();
              }
            }}
            placeholder={
              activeCatalogTitle
                ? `Поиск в «${activeCatalogTitle}»...`
                : "Поиск вещей, магазинов, клиник и услуг..."
            }
            className="w-full min-w-0 bg-transparent text-[16px] text-[#323232] placeholder:text-[#8a94a6] focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange("")}
              aria-label="Очистить поиск"
              className="text-[#8a94a6] hover:text-[#323232] shrink-0 p-[2px]"
            >
              <UiconCross className="size-[16px]" />
            </button>
          )}
        </div>

        {desktopSearchAddon}

        {/* Filter Button */}
        <motion.button
          type="button"
          whileTap={{ scale: 0.95 }}
          onClick={onOpenFilter}
          aria-label="Фильтры"
          className="relative h-[52px] px-[20px] shrink-0 rounded-full bg-white flex items-center justify-center gap-[8px] shadow-[0_2px_10px_rgba(0,30,80,0.04)] hover:bg-[#f4f8ff] transition-colors"
        >
          <UiconSliders className="size-[19px] text-[#323232]" />
          <span className="text-[16px] font-medium text-[#323232]">Фильтры</span>
          {hasActiveFilters && (
            <span className="size-[8px] rounded-full bg-[#007de4]" />
          )}
        </motion.button>

        {/* Notifications / Radar Button */}
        {onOpenNotifications && (
          <motion.button
            type="button"
            whileTap={{ scale: 0.95 }}
            onClick={onOpenNotifications}
            aria-label="Уведомления и радар"
            title="Уведомления и радар"
            className="size-[52px] shrink-0 rounded-full bg-white flex items-center justify-center text-[#323232] shadow-[0_2px_10px_rgba(0,30,80,0.04)] hover:bg-[#f4f8ff] transition-colors"
          >
            <UiconBell className="size-[20px] text-[#323232]" />
          </motion.button>
        )}
      </div>
    </header>
  );
}
