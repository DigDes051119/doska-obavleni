"use client";

import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  UiconHeadset,
  UiconHeart,
  UiconInstagram,
  UiconMoon,
  UiconPlus,
  UiconSun,
} from "@/components/ui/Uicons";
import { APPLE_SNAPPY } from "@/lib/motion";
import { useFavorites } from "@/lib/favorites";
import { useTheme } from "@/lib/theme";

export type NavTab = "board" | "favorites" | "map" | "my-listings" | "profile";

interface BottomNavProps {
  activeTab: NavTab;
  onTabChange?: (tab: NavTab) => void;
  desktopOnly?: boolean;
}

const NAV_TABS: { id: NavTab; label: string; iconSrc?: string }[] = [
  { id: "board", label: "Доска", iconSrc: "/figma/71c68.svg" },
  { id: "favorites", label: "Избранное" },
  { id: "my-listings", label: "Мои объявления", iconSrc: "/figma/86cf0.svg" },
  { id: "map", label: "Карта", iconSrc: "/figma/map-pin.svg" },
  { id: "profile", label: "Профиль", iconSrc: "/figma/26487.svg" },
];

export function BottomNav({
  activeTab,
  onTabChange,
  desktopOnly = false,
}: BottomNavProps) {
  const { count: favoritesCount } = useFavorites();
  const { isDark, toggleTheme, mounted } = useTheme();

  return (
    <>
      {/* Mobile Bottom Capsule Bar */}
      {!desktopOnly && (
        <nav
          aria-label="Основная навигация"
          className="md:hidden fixed bottom-[20px] left-1/2 -translate-x-1/2 w-[calc(100%-24px)] max-w-[384px] bg-white rounded-[32px] p-[5px] flex items-center gap-[2px] z-40 shadow-[0px_180px_25px_rgba(0,0,0,0),0px_115px_23px_rgba(0,0,0,0.01),0px_65px_19.5px_rgba(0,0,0,0.04),0px_29px_14.5px_rgba(0,0,0,0.06),0px_7px_8px_rgba(0,0,0,0.07)]"
        >
          {NAV_TABS.map((tab) => {
            const isActive = activeTab === tab.id;
            const isFav = tab.id === "favorites";

            return (
              <motion.button
                key={tab.id}
                type="button"
                whileTap={{ scale: 0.94 }}
                onClick={() => onTabChange?.(tab.id)}
                aria-label={tab.label}
                className={`relative rounded-[52px] py-[13px] flex items-center justify-center gap-[5px] transition-colors ${
                  isActive
                    ? "px-[11px] shrink-0 text-white"
                    : "flex-1 px-[4px] text-[#323232]"
                }`}
              >
                {isActive && (
                  <motion.div
                    layoutId="bottom-nav-pill"
                    transition={APPLE_SNAPPY}
                    className="absolute inset-0 bg-[#007de4] rounded-[52px] -z-10"
                  />
                )}
                <span className="relative flex items-center justify-center shrink-0">
                  {isFav ? (
                    <UiconHeart
                      className={`size-[20px] shrink-0 ${
                        isActive
                          ? "text-white"
                          : favoritesCount > 0
                            ? "text-[#e11d48]"
                            : "text-[#323232] opacity-80"
                      }`}
                      filled={isActive || favoritesCount > 0}
                    />
                  ) : (
                    <motion.img
                      src={tab.iconSrc}
                      alt={tab.label}
                      animate={isActive ? { scale: [1, 1.14, 1] } : { scale: 1 }}
                      transition={{ duration: 0.25 }}
                      className={`size-[20px] shrink-0 ${
                        isActive ? "brightness-0 invert" : "brightness-0 opacity-80"
                      }`}
                    />
                  )}
                  {isFav && favoritesCount > 0 && !isActive && (
                    <span className="absolute -top-[5px] -right-[7px] min-w-[15px] h-[15px] px-[3px] rounded-full bg-[#007de4] text-white text-[11px] font-semibold flex items-center justify-center leading-none">
                      {favoritesCount > 99 ? "99+" : favoritesCount}
                    </span>
                  )}
                </span>
                <AnimatePresence mode="popLayout">
                  {isActive && (
                    <motion.span
                      initial={{ opacity: 0, width: 0 }}
                      animate={{ opacity: 1, width: "auto" }}
                      exit={{ opacity: 0, width: 0 }}
                      transition={{ duration: 0.18 }}
                      className="text-[15px] font-medium leading-none whitespace-nowrap overflow-hidden"
                    >
                      {tab.label}
                    </motion.span>
                  )}
                </AnimatePresence>
              </motion.button>
            );
          })}
        </nav>
      )}

      {/* Desktop Top Marketplace Navbar */}
      <header
        aria-label="Основная навигация"
        className="hidden md:block fixed top-0 left-0 right-0 z-40 bg-[#e9f0fb]/90 backdrop-blur-md"
      >
        <div className="max-w-[1920px] mx-auto px-[36px] h-[80px] flex items-center justify-between gap-[20px]">
          {/* Clean SVG Brand Logo */}
          <Link
            href="/"
            onClick={(e) => {
              if (onTabChange) {
                e.preventDefault();
                onTabChange("board");
              }
            }}
            aria-label="Kido Desk"
            className="flex items-center shrink-0"
          >
            <img
              src="/kido-logo.svg"
              alt="Kido Desk"
              className="h-[46px] w-auto object-contain select-none"
            />
          </Link>

          {/* Center White Capsule Navigation */}
          <nav
            aria-label="Навигация по разделам"
            className="bg-white rounded-full p-[6px] flex items-center gap-[6px] shadow-[0_6px_22px_rgba(0,30,80,0.06)]"
          >
            {NAV_TABS.map((tab) => {
              const isActive = activeTab === tab.id;
              const isFav = tab.id === "favorites";
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => onTabChange?.(tab.id)}
                  className={`relative h-[46px] px-[14px] xl:px-[20px] rounded-full flex items-center gap-[8px] text-[16px] font-medium whitespace-nowrap transition-colors z-10 ${
                    isActive
                      ? "text-white"
                      : "text-[#323232] hover:bg-[#f4f8ff]"
                  }`}
                >
                  {isActive && (
                    <motion.div
                      layoutId="desktop-nav-pill"
                      transition={APPLE_SNAPPY}
                      className="absolute inset-0 bg-[#007de4] rounded-full -z-10"
                    />
                  )}
                  {isFav ? (
                    <UiconHeart
                      className={`size-[18px] shrink-0 ${
                        isActive
                          ? "text-white"
                          : favoritesCount > 0
                            ? "text-[#e11d48]"
                            : "text-[#323232] opacity-75"
                      }`}
                      filled={isActive || favoritesCount > 0}
                    />
                  ) : (
                    <img
                      src={tab.iconSrc}
                      alt=""
                      className={`size-[18px] shrink-0 ${
                        isActive
                          ? "brightness-0 invert"
                          : "brightness-0 opacity-75"
                      }`}
                    />
                  )}
                  <span>{tab.label}</span>
                  {isFav && favoritesCount > 0 && (
                    <span
                      className={`min-w-[22px] h-[22px] px-[6px] rounded-full text-[13px] font-semibold flex items-center justify-center ${
                        isActive
                          ? "bg-white/25 text-white"
                          : "bg-[#ffe8ed] text-[#e11d48]"
                      }`}
                    >
                      {favoritesCount > 99 ? "99+" : favoritesCount}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Right Controls: Theme, Instagram, Support & Primary CTA */}
          <div className="flex items-center gap-[10px] shrink-0">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={mounted && isDark ? "Включить светлую тему" : "Включить тёмную тему"}
              title={mounted && isDark ? "Светлая тема" : "Тёмная тема"}
              className="size-[48px] rounded-full bg-white text-[#323232] hover:bg-[#f4f8ff] hover:text-[#007de4] shadow-[0_6px_22px_rgba(0,30,80,0.06)] flex items-center justify-center transition-colors shrink-0"
            >
              {mounted && isDark ? (
                <UiconSun className="size-[20px]" />
              ) : (
                <UiconMoon className="size-[19px]" />
              )}
            </button>
            <a
              href="https://www.instagram.com/kido_desk_kg?knvt=MWxpZ2RiZmhybXM1cA=="
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Instagram Kido Desk"
              title="Наш Instagram"
              className="size-[48px] rounded-full bg-white text-[#323232] hover:bg-[#f4f8ff] hover:text-[#007de4] shadow-[0_6px_22px_rgba(0,30,80,0.06)] flex items-center justify-center transition-colors shrink-0"
            >
              <UiconInstagram className="size-[20px]" />
            </a>
            <a
              href="https://wa.me/996778051119"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Поддержка в WhatsApp"
              title="Поддержка в WhatsApp"
              className="size-[48px] rounded-full bg-white text-[#323232] hover:bg-[#f4f8ff] hover:text-[#007de4] shadow-[0_6px_22px_rgba(0,30,80,0.06)] flex items-center justify-center transition-colors shrink-0"
            >
              <UiconHeadset className="size-[20px]" />
            </a>
            <Link
              href="/my-listings/new"
              className="h-[48px] px-[16px] xl:px-[22px] rounded-full bg-[#007de4] hover:bg-[#006ecc] text-white text-[16px] font-medium flex items-center gap-[8px] whitespace-nowrap shrink-0 shadow-[0_6px_18px_rgba(0,125,228,0.26)] transition-colors"
            >
              <UiconPlus className="size-[17px]" />
              Подать объявление
            </Link>
          </div>
        </div>
      </header>
    </>
  );
}
