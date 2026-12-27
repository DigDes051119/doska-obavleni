"use client";

import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { Plus } from "lucide-react";
import { APPLE_SNAPPY } from "@/lib/motion";

export type NavTab = "board" | "map" | "my-listings" | "profile";

interface BottomNavProps {
  activeTab: NavTab;
  onTabChange?: (tab: NavTab) => void;
}

const NAV_TABS: { id: NavTab; label: string; iconSrc: string }[] = [
  { id: "board", label: "Доска", iconSrc: "/figma/71c68.svg" },
  { id: "my-listings", label: "Мои объявления", iconSrc: "/figma/86cf0.svg" },
  { id: "map", label: "Карта", iconSrc: "/figma/map-pin.svg" },
  { id: "profile", label: "Профиль", iconSrc: "/figma/26487.svg" },
];

export function BottomNav({ activeTab, onTabChange }: BottomNavProps) {
  return (
    <>
      {/* Mobile Bottom Capsule Bar */}
      <nav
        aria-label="Основная навигация"
        className="md:hidden fixed bottom-[20px] left-1/2 -translate-x-1/2 w-[305px] bg-white rounded-[32px] p-[5px] flex items-center gap-[4px] z-40 shadow-[0px_180px_25px_rgba(0,0,0,0),0px_115px_23px_rgba(0,0,0,0.01),0px_65px_19.5px_rgba(0,0,0,0.04),0px_29px_14.5px_rgba(0,0,0,0.06),0px_7px_8px_rgba(0,0,0,0.07)]"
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
                    className="text-[14px] font-normal leading-none whitespace-nowrap overflow-hidden"
                  >
                    {tab.label}
                  </motion.span>
                )}
              </AnimatePresence>
            </motion.button>
          );
        })}
      </nav>

      {/* Desktop Floating Left Sidebar */}
      <aside
        aria-label="Основная навигация"
        className="hidden md:flex fixed left-[20px] top-[20px] bottom-[20px] w-[236px] bg-white rounded-[28px] p-[16px] z-40 shadow-[0_12px_36px_rgba(0,30,80,0.06)] flex-col justify-between"
      >
        <div className="space-y-[20px]">
          {/* Brand Header */}
          <Link
            href="/"
            onClick={(e) => {
              if (onTabChange) {
                e.preventDefault();
                onTabChange("board");
              }
            }}
            className="flex items-center gap-[11px] px-[8px] pt-[4px]"
          >
            <img
              src="/favicon.png"
              alt="Kido Desk"
              className="size-[38px] rounded-[12px] object-cover shrink-0 shadow-[0_2px_8px_rgba(0,125,228,0.18)]"
            />
            <div className="min-w-0">
              <p className="text-[16px] font-semibold text-[#323232] leading-tight truncate">
                Kido Desk
              </p>
              <p className="text-[11.5px] text-[#8a94a6] truncate">Бишкек</p>
            </div>
          </Link>

          {/* Navigation Items */}
          <nav className="space-y-[4px]">
            {NAV_TABS.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => onTabChange?.(tab.id)}
                  className={`relative w-full h-[46px] px-[14px] rounded-full flex items-center gap-[11px] text-[14px] font-medium transition-colors z-10 ${
                    isActive
                      ? "text-[#007de4]"
                      : "text-[#323232] hover:bg-[#f4f8ff]"
                  }`}
                >
                  {isActive && (
                    <motion.div
                      layoutId="desktop-nav-pill"
                      transition={APPLE_SNAPPY}
                      className="absolute inset-0 bg-[#deeaff] rounded-full -z-10"
                    />
                  )}
                  <img
                    src={tab.iconSrc}
                    alt=""
                    className={`size-[20px] shrink-0 transition-opacity ${
                      isActive ? "opacity-100" : "brightness-0 opacity-75"
                    }`}
                  />
                  <span className="truncate">{tab.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Bottom CTA & Links */}
        <div className="space-y-[12px]">
          <Link
            href="/my-listings/new"
            className="w-full h-[44px] rounded-full bg-[#007de4] hover:bg-[#006ecc] text-white text-[13.5px] font-medium flex items-center justify-center gap-[6px] shadow-[0_6px_18px_rgba(0,125,228,0.28)] transition-colors"
          >
            <Plus className="size-[17px]" strokeWidth={2.2} />
            Подать объявление
          </Link>

          <div className="flex items-center justify-center gap-[12px] text-[11.5px] text-[#8a94a6] pt-[2px]">
            <Link href="/tariffs" className="hover:text-[#007de4] transition-colors">
              Тарифы
            </Link>
            <span className="opacity-40">•</span>
            <Link
              href="/legal/privacy"
              className="hover:text-[#007de4] transition-colors"
            >
              Правовая инфо
            </Link>
          </div>
        </div>
      </aside>
    </>
  );
}
