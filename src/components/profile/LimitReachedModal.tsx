"use client";

import { useState } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "framer-motion";
import { X, Crown } from "lucide-react";
import { TariffsModal } from "./TariffsModal";
import type { UserPlan } from "@/types/database";

interface LimitReachedModalProps {
  isOpen: boolean;
  title?: string;
  message: string;
  currentPlan?: UserPlan;
  onClose: () => void;
}

export function LimitReachedModal({
  isOpen,
  title = "Достигнут лимит тарифа",
  message,
  currentPlan = "free",
  onClose,
}: LimitReachedModalProps) {
  const [isTariffsOpen, setIsTariffsOpen] = useState(false);

  if (typeof document === "undefined") return null;

  return (
    <>
      {createPortal(
        <AnimatePresence>
          {isOpen && (
            <>
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.25 }}
                onClick={onClose}
                className="fixed inset-0 bg-black/35 backdrop-blur-[3px] z-[115]"
              />
              <motion.div
                initial={{ opacity: 0, scale: 0.94, filter: "blur(6px)" }}
                animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
                exit={{ opacity: 0, scale: 0.94, filter: "blur(4px)" }}
                transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[calc(100%-38px)] max-w-[340px] bg-white rounded-[28px] p-[24px] z-[115] shadow-2xl text-center space-y-[14px]"
              >
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Закрыть"
                  className="absolute top-[14px] right-[14px] size-[32px] rounded-full bg-[#f0f4fa] flex items-center justify-center text-[#323232]"
                >
                  <X className="size-[16px]" />
                </button>

                <div className="size-[60px] rounded-full bg-[#deeaff] text-[#007de4] flex items-center justify-center mx-auto">
                  <Crown className="size-[26px]" />
                </div>

                <div className="space-y-[6px]">
                  <h3 className="text-[18px] font-semibold text-[#323232]">
                    {title}
                  </h3>
                  <p className="text-[13px] text-[#8a94a6] leading-[1.45]">
                    {message}
                  </p>
                </div>

                <div className="space-y-[8px] pt-[2px]">
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.96 }}
                    onClick={() => {
                      onClose();
                      setIsTariffsOpen(true);
                    }}
                    className="w-full h-[46px] rounded-full bg-[#007de4] text-white text-[14px] font-medium shadow-[0_4px_14px_rgba(0,125,228,0.28)]"
                  >
                    Смотреть тарифы
                  </motion.button>
                  <button
                    type="button"
                    onClick={onClose}
                    className="w-full h-[40px] rounded-full bg-[#f0f4fa] text-[#323232] text-[13px] font-medium"
                  >
                    Позже
                  </button>
                </div>
              </motion.div>
            </>
          )}
        </AnimatePresence>,
        document.body
      )}

      <TariffsModal
        isOpen={isTariffsOpen}
        currentPlan={currentPlan}
        onClose={() => setIsTariffsOpen(false)}
      />
    </>
  );
}
