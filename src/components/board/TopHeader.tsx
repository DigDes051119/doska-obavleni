"use client";

import { motion, AnimatePresence } from "framer-motion";
import { Search, X } from "lucide-react";
import type { ListingType } from "@/types/database";

interface TopHeaderProps {
  activeType: ListingType;
  onTypeChange: (type: ListingType) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  isSearchOpen: boolean;
  onToggleSearch: () => void;
  onOpenFilter: () => void;
  hasActiveFilters?: boolean;
}

export function TopHeader({
  activeType,
  onTypeChange,
  searchQuery,
  onSearchChange,
  isSearchOpen,
  onToggleSearch,
  onOpenFilter,
  hasActiveFilters = false,
}: TopHeaderProps) {
  return (
    <header className="fixed top-0 left-1/2 -translate-x-1/2 w-full max-w-[430px] md:left-[max(276px,calc(50%-684px))] md:right-[max(0px,calc(50%-960px))] md:translate-x-0 md:w-auto md:max-w-none z-30 px-[19px] md:px-[28px] pt-[19px] pb-[10px] bg-[#e9f0fb]/85 backdrop-blur-md">
      <div className="max-w-[1160px] mx-auto flex items-center justify-between gap-[8px] md:gap-[12px]">
        {/* Mobile/Tablet Search Toggle Button */}
        <motion.button
          type="button"
          whileTap={{ scale: 0.92 }}
          onClick={onToggleSearch}
          aria-label="Поиск"
          className="lg:hidden size-[45px] shrink-0 rounded-[32px] bg-white flex items-center justify-center p-[8px] shadow-[0_2px_10px_rgba(0,30,80,0.04)]"
        >
          {isSearchOpen ? (
            <X className="size-[20px] text-[#323232]" strokeWidth={1.75} />
          ) : (
            <img src="/figma/dd6a4.svg" alt="Поиск" className="size-[24px]" />
          )}
        </motion.button>

        {/* Segmented Control: Объявления / Услуги */}
        <div className="flex-1 lg:flex-none lg:w-[280px] h-[45px] bg-white rounded-full p-[4px] flex items-center relative shadow-[0_2px_10px_rgba(0,30,80,0.04)]">
          {(["ad", "service"] as const).map((tab) => {
            const isActive = activeType === tab;
            const label = tab === "ad" ? "Объявления" : "Услуги";
            return (
              <button
                key={tab}
                type="button"
                onClick={() => onTypeChange(tab)}
                className={`relative flex-1 h-full rounded-full text-[14px] font-medium transition-colors z-10 ${
                  isActive ? "text-[#007de4]" : "text-[#323232]"
                }`}
              >
                {isActive && (
                  <motion.div
                    layoutId="board-type-pill"
                    transition={{ type: "spring", stiffness: 450, damping: 34 }}
                    className="absolute inset-0 bg-[#deeaff] rounded-full -z-10"
                  />
                )}
                {label}
              </button>
            );
          })}
        </div>

        {/* Desktop Inline Search Bar */}
        <div className="hidden lg:flex flex-1 max-w-[380px] h-[45px] bg-white rounded-full px-[16px] items-center gap-[8px] shadow-[0_2px_10px_rgba(0,30,80,0.04)]">
          <Search className="size-[17px] text-[#8a94a6] shrink-0" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={
              activeType === "ad"
                ? "Поиск объявлений..."
                : "Поиск услуг..."
            }
            className="w-full bg-transparent text-[13.5px] text-[#323232] placeholder:text-[#8a94a6] focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange("")}
              aria-label="Очистить поиск"
              className="text-[#8a94a6] hover:text-[#323232]"
            >
              <X className="size-[15px]" />
            </button>
          )}
        </div>

        {/* Filter Button */}
        <motion.button
          type="button"
          whileTap={{ scale: 0.92 }}
          onClick={onOpenFilter}
          aria-label="Фильтр"
          className="relative size-[45px] shrink-0 rounded-[32px] bg-white flex items-center justify-center p-[8px] shadow-[0_2px_10px_rgba(0,30,80,0.04)]"
        >
          <img src="/figma/7b371.svg" alt="Фильтр" className="size-[24px]" />
          {hasActiveFilters && (
            <span className="absolute top-[10px] right-[10px] size-[7px] rounded-full bg-[#007de4]" />
          )}
        </motion.button>
      </div>

      {/* Expandable Mobile Search Input */}
      <AnimatePresence>
        {isSearchOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0, marginTop: 0 }}
            animate={{ opacity: 1, height: 42, marginTop: 10 }}
            exit={{ opacity: 0, height: 0, marginTop: 0 }}
            transition={{ type: "spring", stiffness: 380, damping: 30 }}
            className="lg:hidden overflow-hidden"
          >
            <div className="h-[42px] bg-white rounded-full px-[14px] flex items-center gap-[8px] shadow-[0_2px_10px_rgba(0,30,80,0.04)]">
              <Search className="size-[16px] text-[#8a94a6] shrink-0" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder={
                  activeType === "ad"
                    ? "Поиск объявлений..."
                    : "Поиск услуг..."
                }
                autoFocus
                className="w-full bg-transparent text-[13px] text-[#323232] placeholder:text-[#8a94a6] focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => onSearchChange("")}
                  className="text-[#8a94a6] hover:text-[#323232]"
                >
                  <X className="size-[15px]" />
                </button>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
