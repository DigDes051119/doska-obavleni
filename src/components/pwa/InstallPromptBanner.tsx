"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Download, Share, X } from "lucide-react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export function InstallPromptBanner() {
  const [visible, setVisible] = useState(false);
  const [isIOS, setIsIOS] = useState(false);
  const [showIosHint, setShowIosHint] = useState(false);
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const isStandalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;
    if (isStandalone) return;

    if (window.localStorage.getItem("kido_install_dismissed")) return;

    const ua = window.navigator.userAgent;
    const ios = /iPad|iPhone|iPod/.test(ua);
    setIsIOS(ios);

    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
      setVisible(true);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstall);

    const timer = setTimeout(() => {
      setVisible(true);
    }, 1500);

    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstall);
      clearTimeout(timer);
    };
  }, []);

  function handleDismiss() {
    if (typeof window !== "undefined") {
      window.localStorage.setItem("kido_install_dismissed", "1");
    }
    setVisible(false);
  }

  async function handleInstallClick() {
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === "accepted") {
        handleDismiss();
      }
      setDeferredPrompt(null);
    } else if (isIOS) {
      setShowIosHint(true);
    } else {
      setShowIosHint(true);
    }
  }

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 0, y: -24, filter: "blur(6px)" }}
          animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
          exit={{ opacity: 0, y: -24, filter: "blur(6px)" }}
          transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
          className="fixed top-[12px] left-1/2 -translate-x-1/2 w-[calc(100%-24px)] max-w-[369px] z-[90] bg-white/95 backdrop-blur-md rounded-[22px] p-[12px] shadow-[0_10px_30px_rgba(0,25,70,0.14)] space-y-[8px]"
        >
          <div className="flex items-center gap-[10px]">
            <img
              src="/illustrations/empty-profile.jpg"
              alt="Kido"
              className="size-[42px] rounded-[12px] object-cover shrink-0 bg-[#deeaff]"
            />

            <div className="flex-1 min-w-0">
              <p className="text-[13px] font-semibold text-[#323232] leading-tight">
                Kido
              </p>
              <p className="text-[11px] text-[#8a94a6] mt-[2px] leading-tight">
                Удобнее как приложение
              </p>
            </div>

            <motion.button
              type="button"
              whileTap={{ scale: 0.94 }}
              onClick={handleInstallClick}
              className="h-[34px] px-[12px] rounded-full bg-[#007de4] text-white text-[12px] font-medium flex items-center gap-[4px] shrink-0"
            >
              <Download className="size-[13px]" />
              Установить приложение
            </motion.button>

            <button
              type="button"
              onClick={handleDismiss}
              aria-label="Закрыть"
              className="size-[28px] rounded-full bg-[#f0f4fa] flex items-center justify-center text-[#323232] shrink-0"
            >
              <X className="size-[14px]" />
            </button>
          </div>

          {showIosHint && (
            <div className="bg-[#f0f4fa] rounded-[14px] px-[12px] py-[8px] text-[11px] text-[#323232] flex items-center gap-[6px]">
              <Share className="size-[13px] text-[#007de4] shrink-0" />
              <span>
                {isIOS
                  ? "В Safari нажмите «Поделиться» внизу и выберите «На экран „Домой“»."
                  : "В меню браузера (⋮) выберите «Установить приложение» или «Добавить на гл. экран»."}
              </span>
            </div>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
