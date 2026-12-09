"use client";

import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "framer-motion";
import { X, Check, ShieldCheck, Sparkles } from "lucide-react";
import { PLAN_CONFIGS } from "@/lib/plans";
import type { UserPlan } from "@/types/database";

interface TariffsModalProps {
  isOpen: boolean;
  currentPlan: UserPlan;
  onClose: () => void;
}

export function TariffsModal({
  isOpen,
  currentPlan,
  onClose,
}: TariffsModalProps) {
  if (typeof document === "undefined") return null;

  const plans: UserPlan[] = ["free", "pro", "max"];

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/35 backdrop-blur-[3px] z-[110]"
          />
          <motion.div
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
            drag="y"
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 0.45 }}
            onDragEnd={(_, info) => {
              if (info.offset.y > 100 || info.velocity.y > 400) onClose();
            }}
            className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[393px] max-h-[90dvh] bg-[#e9f0fb] rounded-t-[32px] z-[110] flex flex-col overflow-hidden shadow-2xl"
          >
            <div className="pt-[10px] pb-[6px] flex justify-center shrink-0">
              <div className="w-[36px] h-[4px] bg-[#cbd5e1] rounded-full" />
            </div>

            <div className="px-[20px] pb-[12px] flex items-center justify-between shrink-0">
              <h2 className="text-[20px] font-semibold text-[#323232]">
                Тарифы
              </h2>
              <button
                type="button"
                onClick={onClose}
                className="size-[34px] rounded-full bg-white flex items-center justify-center text-[#323232]"
              >
                <X className="size-[17px]" />
              </button>
            </div>

            <div className="overflow-y-auto no-scrollbar px-[19px] pb-[28px] space-y-[12px]">
              {plans.map((planId) => {
                const cfg = PLAN_CONFIGS[planId];
                const isCurrent = currentPlan === planId;
                const isPopular = planId === "pro";

                return (
                  <div
                    key={planId}
                    className={`bg-white rounded-[26px] p-[18px] space-y-[12px] shadow-[0_2px_12px_rgba(0,30,80,0.04)] ${
                      isCurrent ? "ring-2 ring-[#007de4]" : ""
                    }`}
                  >
                    <div className="flex items-center justify-between gap-[8px]">
                      <div className="flex items-center gap-[8px]">
                        <span className="text-[18px] font-semibold text-[#323232]">
                          {cfg.name}
                        </span>
                        {cfg.isVerified && (
                          <span className="inline-flex items-center gap-[4px] px-[8px] py-[2px] rounded-full bg-[#deeaff] text-[#007de4] text-[11px] font-medium">
                            <ShieldCheck className="size-[12px]" />
                            Проверен
                          </span>
                        )}
                        {isPopular && !isCurrent && (
                          <span className="inline-flex items-center gap-[3px] px-[8px] py-[2px] rounded-full bg-[#fef3c7] text-[#d97706] text-[11px] font-medium">
                            <Sparkles className="size-[11px]" />
                            Популярный
                          </span>
                        )}
                      </div>
                      <span className="text-[14px] font-semibold text-[#007de4]">
                        {cfg.priceLabel}
                      </span>
                    </div>

                    <ul className="space-y-[7px]">
                      {cfg.features.map((feat, i) => (
                        <li
                          key={i}
                          className="flex items-start gap-[8px] text-[13px] text-[#323232] leading-[1.35]"
                        >
                          <Check className="size-[15px] text-[#007de4] shrink-0 mt-[2px]" />
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>

                    {isCurrent ? (
                      <div className="w-full h-[42px] rounded-full bg-[#deeaff] text-[#007de4] text-[13px] font-medium flex items-center justify-center">
                        Текущий тариф
                      </div>
                    ) : (
                      <a
                        href={`https://wa.me/996778051119?text=${encodeURIComponent(
                          planId === "pro"
                            ? "Здравствуйте! Я хочу купить подписку Pro (800 с/мес) в Kido — 25 публикаций и статус «Проверен»."
                            : "Здравствуйте! Я хочу купить подписку Max (1200 с/мес) в Kido — безлимитные публикации и статус «Проверен»."
                        )}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-full h-[42px] rounded-full bg-[#007de4] text-white text-[13px] font-medium flex items-center justify-center shadow-[0_4px_12px_rgba(0,125,228,0.24)]"
                      >
                        Купить {cfg.name}
                      </a>
                    )}
                  </div>
                );
              })}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>,
    document.body
  );
}
