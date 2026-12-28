"use client";

import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "framer-motion";
import { X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { UiconEnvelope, UiconUser } from "@/components/ui/Uicons";

interface AuthPromptModalProps {
  isOpen: boolean;
  onClose: () => void;
  nextPath?: string;
  description?: string;
}

export function AuthPromptModal({
  isOpen,
  onClose,
  nextPath,
  description,
}: AuthPromptModalProps) {
  if (typeof document === "undefined") return null;

  async function handleGoogleLogin() {
    const supabase = createClient();
    const redirectTo = nextPath
      ? `${window.location.origin}/api/auth/callback?next=${encodeURIComponent(nextPath)}`
      : `${window.location.origin}/api/auth/callback`;
    await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo,
      },
    });
  }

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
            initial={{ opacity: 0, scale: 0.94, filter: "blur(6px)" }}
            animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
            exit={{ opacity: 0, scale: 0.94, filter: "blur(4px)" }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[calc(100%-38px)] max-w-[340px] bg-white rounded-[28px] p-[24px] z-[110] shadow-2xl text-center space-y-[16px]"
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
              <UiconUser className="size-[26px]" />
            </div>

            <div className="space-y-[6px]">
              <h2 className="text-[20px] font-semibold text-[#323232]">
                Нужна авторизация
              </h2>
              <p className="text-[15px] text-[#8a94a6] leading-[1.45]">
                {description ??
                  "Войдите в аккаунт, чтобы увидеть контакты и связаться с продавцом"}
              </p>
            </div>

            <motion.button
              type="button"
              whileTap={{ scale: 0.96 }}
              onClick={handleGoogleLogin}
              className="w-full h-[48px] rounded-full bg-[#007de4] text-white text-[16px] font-medium flex items-center justify-center gap-[8px] shadow-[0_4px_14px_rgba(0,125,228,0.28)]"
            >
              <UiconEnvelope className="size-[17px]" />
              Войти с помощью Google
            </motion.button>
          </motion.div>
        </>
      )}
    </AnimatePresence>,
    document.body
  );
}
