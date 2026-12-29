"use client";

import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { Plus } from "lucide-react";
import { APPLE_SNAPPY } from "@/lib/motion";

export type NavTab = "board" | "map" | "my-listings" | "profile";

interface BottomNavProps {
  activeTab: NavTab;
  onTabChange?: (tab: NavTab) => void;
  desktopOnly?: boolean;
}

const NAV_TABS: { id: NavTab; label: string; iconSrc: string }[] = [
  { id: "board", label: "Доска", iconSrc: "/figma/71c68.svg" },
  { id: "my-listings", label: "Мои объявления", iconSrc: "/figma/86cf0.svg" },
  { id: "map", label: "Карта", iconSrc: "/figma/map-pin.svg" },
  { id: "profile", label: "Профиль", iconSrc: "/figma/26487.svg" },
];

export function BottomNav({
  activeTab,
  onTabChange,
  desktopOnly = false,
}: BottomNavProps) {
  return (
    <>
      {/* Mobile Bottom Capsule Bar */}
      {!desktopOnly && (
        <nav
          aria-label="Основная навигация"
          className="md:hidden fixed bottom-[20px] left-1/2 -translate-x-1/2 w-[332px] bg-white rounded-[32px] p-[5px] flex items-center gap-[4px] z-40 shadow-[0px_180px_25px_rgba(0,0,0,0),0px_115px_23px_rgba(0,0,0,0.01),0px_65px_19.5px_rgba(0,0,0,0.04),0px_29px_14.5px_rgba(0,0,0,0.06),0px_7px_8px_rgba(0,0,0,0.07)]"
        >
        {NAV_TABS.map((tab) => {
          const isActive = activeTab === tab.id;

          return (
            <motion.button
              key={tab.id}
              type="button"
              whileTap={{ scale: 0.94 }}
              onClick={() => onTabChange?.(tab.id)}
              className={`relative rounded-[52px] py-[13px] flex items-center justify-center gap-[6px] transition-colors ${
                isActive
                  ? "px-[12px] shrink-0 text-white"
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
              <motion.img
                src={tab.iconSrc}
                alt={tab.label}
                animate={isActive ? { scale: [1, 1.14, 1] } : { scale: 1 }}
                transition={{ duration: 0.25 }}
                className={`size-[20px] shrink-0 ${
                  isActive ? "brightness-0 invert" : "brightness-0 opacity-80"
                }`}
              />
              <AnimatePresence mode="popLayout">
                {isActive && (
                  <motion.span
                    initial={{ opacity: 0, width: 0 }}
                    animate={{ opacity: 1, width: "auto" }}
                    exit={{ opacity: 0, width: 0 }}
                    transition={{ duration: 0.18 }}
                    className="text-[16px] font-normal leading-none whitespace-nowrap overflow-hidden"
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
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => onTabChange?.(tab.id)}
                  className={`relative h-[46px] px-[22px] rounded-full flex items-center gap-[9px] text-[15.5px] font-medium whitespace-nowrap transition-colors z-10 ${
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
                  <img
                    src={tab.iconSrc}
                    alt=""
                    className={`size-[18px] shrink-0 ${
                      isActive
                        ? "brightness-0 invert"
                        : "brightness-0 opacity-75"
                    }`}
                  />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Right Primary CTA */}
          <Link
            href="/my-listings/new"
            className="h-[48px] px-[22px] rounded-full bg-[#007de4] hover:bg-[#006ecc] text-white text-[15.5px] font-medium flex items-center gap-[8px] whitespace-nowrap shrink-0 shadow-[0_6px_18px_rgba(0,125,228,0.26)] transition-colors"
          >
            <Plus className="size-[17px]" strokeWidth={2.2} />
            Подать объявление
          </Link>
        </div>
      </header>
    </>
  );
}
