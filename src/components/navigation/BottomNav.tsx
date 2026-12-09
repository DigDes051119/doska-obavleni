"use client";

import { motion, AnimatePresence } from "framer-motion";
import { APPLE_SNAPPY } from "@/lib/motion";

export type NavTab = "board" | "map" | "my-listings" | "profile";

interface BottomNavProps {
  activeTab: NavTab;
  onTabChange?: (tab: NavTab) => void;
}

export function BottomNav({ activeTab, onTabChange }: BottomNavProps) {
  const tabs: { id: NavTab; label: string; iconSrc: string }[] = [
    { id: "board", label: "Доска", iconSrc: "/figma/71c68.svg" },
    { id: "map", label: "Карта", iconSrc: "/figma/map-pin.svg" },
    { id: "my-listings", label: "Мои объявления", iconSrc: "/figma/86cf0.svg" },
    { id: "profile", label: "Профиль", iconSrc: "/figma/26487.svg" },
  ];

  return (
    <nav
      aria-label="Основная навигация"
      className="fixed bottom-[20px] left-1/2 -translate-x-1/2 min-w-[295px] bg-white rounded-[32px] p-[5px] flex items-center gap-[4px] z-40 shadow-[0px_180px_25px_rgba(0,0,0,0),0px_115px_23px_rgba(0,0,0,0.01),0px_65px_19.5px_rgba(0,0,0,0.04),0px_29px_14.5px_rgba(0,0,0,0.06),0px_7px_8px_rgba(0,0,0,0.07)]"
    >
      {tabs.map((tab) => {
        const isActive = activeTab === tab.id;

        return (
          <motion.button
            key={tab.id}
            type="button"
            whileTap={{ scale: 0.94 }}
            onClick={() => onTabChange?.(tab.id)}
            className={`relative rounded-[52px] px-[14px] py-[13px] flex items-center justify-center gap-[8px] transition-colors ${
              isActive
                ? "shrink-0 text-white"
                : "flex-1 min-w-px text-[#323232]"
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
  );
}
