"use client";

import { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "framer-motion";
import type { NavTab } from "@/components/navigation/BottomNav";

interface OnboardingStep {
  title: string;
  description: string;
  image: string;
}

const SECTION_STEPS: Record<NavTab, OnboardingStep[]> = {
  board: [
    {
      title: "Объявления и услуги",
      description:
        "Переключайтесь сверху между детскими товарами от родителей и проверенными услугами.",
      image: "/illustrations/empty-board.jpg",
    },
    {
      title: "Поиск, фильтры и свайп",
      description:
        "Ищите по названию, фильтруйте по категориям и листайте фото прямо на карточках свайпом.",
      image: "/illustrations/empty-board.jpg",
    },
  ],
  favorites: [
    {
      title: "Избранное и семья",
      description:
        "Сохраняйте понравившиеся объявления сердечком и отправляйте подборку мужу или бабушке одной ссылкой в WhatsApp.",
      image: "/illustrations/empty-board.jpg",
    },
  ],
  "my-listings": [
    {
      title: "Размещайте за минуту",
      description:
        "Нажмите «+ Добавить» внизу экрана, чтобы опубликовать товар, услугу или отдать вещи даром.",
      image: "/illustrations/empty-my-listings.jpg",
    },
    {
      title: "Управляйте статусами",
      description:
        "Все ваши карточки разделены на Активные, Черновики и Архив — меняйте статус в одно касание.",
      image: "/illustrations/empty-my-listings.jpg",
    },
  ],
  map: [
    {
      title: "Карта Бишкека для родителей",
      description:
        "Проверяйте качество воздуха (AQI) в реальном времени, находите зелёные парки и детские площадки.",
      image: "/illustrations/empty-board.jpg",
    },
  ],
  profile: [
    {
      title: "Заполните контакты",
      description:
        "Укажите телефон и город, чтобы другие родители могли быстро с вами связаться по объявлениям.",
      image: "/illustrations/empty-profile.jpg",
    },
    {
      title: "Смените фото профиля",
      description:
        "Нажмите на аватар сверху, чтобы загрузить свою фотографию — она автоматически сожмётся в WebP.",
      image: "/illustrations/empty-profile.jpg",
    },
  ],
};

interface SectionOnboardingProps {
  section: NavTab;
  isAuthenticated: boolean;
}

export function SectionOnboarding({
  section,
  isAuthenticated,
}: SectionOnboardingProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [stepIndex, setStepIndex] = useState(0);

  useEffect(() => {
    if (!isAuthenticated || typeof window === "undefined") {
      setIsOpen(false);
      return;
    }

    const storageKey = `doska_onboarding_seen_${section}`;
    const alreadySeen = window.localStorage.getItem(storageKey);
    if (!alreadySeen) {
      setStepIndex(0);
      const timer = setTimeout(() => setIsOpen(true), 450);
      return () => clearTimeout(timer);
    } else {
      setIsOpen(false);
    }
  }, [section, isAuthenticated]);

  function markSeenAndClose() {
    if (typeof window !== "undefined") {
      window.localStorage.setItem(`doska_onboarding_seen_${section}`, "1");
    }
    setIsOpen(false);
  }

  function handleNext() {
    const steps = SECTION_STEPS[section];
    if (stepIndex < steps.length - 1) {
      setStepIndex((prev) => prev + 1);
    } else {
      markSeenAndClose();
    }
  }

  if (typeof document === "undefined") return null;

  const steps = SECTION_STEPS[section];
  const current = steps[stepIndex] ?? steps[0];
  const isLast = stepIndex === steps.length - 1;

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.28 }}
            onClick={markSeenAndClose}
            className="fixed inset-0 bg-black/35 backdrop-blur-[3px] z-[115]"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.94, filter: "blur(6px)" }}
            animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
            exit={{ opacity: 0, scale: 0.94, filter: "blur(4px)" }}
            transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
            className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[calc(100%-38px)] max-w-[340px] bg-white rounded-[28px] p-[22px] z-[115] shadow-2xl text-center space-y-[14px]"
          >
            <img
              src={current.image}
              alt={current.title}
              className="size-[116px] mx-auto object-contain rounded-[18px]"
            />

            <AnimatePresence mode="wait">
              <motion.div
                key={`${section}-${stepIndex}`}
                initial={{ opacity: 0, filter: "blur(4px)" }}
                animate={{ opacity: 1, filter: "blur(0px)" }}
                exit={{ opacity: 0, filter: "blur(4px)" }}
                transition={{ duration: 0.24 }}
                className="space-y-[6px]"
              >
                <h3 className="text-[20px] font-semibold text-[#323232]">
                  {current.title}
                </h3>
                <p className="text-[15px] text-[#8a94a6] leading-[1.45]">
                  {current.description}
                </p>
              </motion.div>
            </AnimatePresence>

            {/* Step Dots */}
            <div className="flex items-center justify-center gap-[6px] pt-[2px]">
              {steps.map((_, idx) => (
                <span
                  key={idx}
                  className={`h-[6px] rounded-full transition-all duration-300 ${
                    idx === stepIndex
                      ? "w-[22px] bg-[#007de4]"
                      : "w-[6px] bg-[#deeaff]"
                  }`}
                />
              ))}
            </div>

            {/* Buttons */}
            <div className="flex items-center gap-[8px] pt-[4px]">
              <button
                type="button"
                onClick={markSeenAndClose}
                className="flex-1 h-[44px] rounded-full bg-[#f0f4fa] text-[#323232] text-[15px] font-medium"
              >
                Пропустить
              </button>
              <motion.button
                type="button"
                whileTap={{ scale: 0.96 }}
                onClick={handleNext}
                className="flex-[1.3] h-[44px] rounded-full bg-[#007de4] text-white text-[16px] font-medium shadow-[0_4px_14px_rgba(0,125,228,0.28)]"
              >
                {isLast ? "Понятно" : "Далее"}
              </motion.button>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>,
    document.body
  );
}
