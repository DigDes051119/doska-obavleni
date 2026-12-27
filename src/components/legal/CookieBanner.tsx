"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Cookie } from "lucide-react";
import {
  COOKIE_CONSENT_EVENT,
  getCookieConsent,
  saveCookieConsent,
} from "@/lib/cookie-consent";

export function CookieBanner() {
  const pathname = usePathname();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (pathname?.startsWith("/admin")) {
      setVisible(false);
      return;
    }
    if (window.location.hostname.startsWith("admin.")) {
      setVisible(false);
      return;
    }

    const sync = () => {
      setVisible(getCookieConsent() === null);
    };

    sync();
    window.addEventListener(COOKIE_CONSENT_EVENT, sync);
    return () => window.removeEventListener(COOKIE_CONSENT_EVENT, sync);
  }, [pathname]);

  function handleAcceptAll() {
    saveCookieConsent(true);
    setVisible(false);
  }

  function handleEssentialOnly() {
    saveCookieConsent(false);
    setVisible(false);
  }

  return (
    <AnimatePresence>
      {visible && (
        <motion.aside
          role="dialog"
          aria-live="polite"
          aria-label="Уведомление о cookie"
          initial={{ opacity: 0, y: 20, filter: "blur(6px)" }}
          animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
          exit={{ opacity: 0, y: 20, filter: "blur(6px)" }}
          transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
          className="fixed bottom-[90px] left-1/2 -translate-x-1/2 md:left-auto md:translate-x-0 md:right-[24px] md:bottom-[24px] w-[calc(100%-38px)] max-w-[355px] z-50 bg-white/95 backdrop-blur-md rounded-[24px] p-[14px] shadow-[0_12px_36px_rgba(0,25,70,0.16)] border border-white"
        >
          <div className="flex items-start gap-[10px]">
            <div className="size-[34px] rounded-full bg-[#deeaff] text-[#007de4] flex items-center justify-center shrink-0 mt-[1px]">
              <Cookie className="size-[17px]" />
            </div>
            <div className="min-w-0 space-y-[4px]">
              <p className="text-[15px] font-semibold text-[#323232] leading-tight">
                Мы используем cookie
              </p>
              <p className="text-[13.5px] text-[#64748b] leading-[1.4]">
                Технические — для входа и работы сайта, аналитические — чтобы улучшать сервис. Без рекламы.{" "}
                <Link
                  href="/legal/cookies"
                  className="text-[#007de4] font-medium underline underline-offset-2"
                >
                  Cookie
                </Link>
                {" · "}
                <Link
                  href="/legal/privacy"
                  className="text-[#007de4] font-medium underline underline-offset-2"
                >
                  Политика
                </Link>
              </p>
            </div>
          </div>

          <div className="mt-[12px] grid grid-cols-2 gap-[8px]">
            <motion.button
              type="button"
              whileTap={{ scale: 0.96 }}
              onClick={handleEssentialOnly}
              className="h-[38px] rounded-full bg-[#f0f4fa] text-[#323232] text-[14px] font-medium"
            >
              Только необходимые
            </motion.button>
            <motion.button
              type="button"
              whileTap={{ scale: 0.96 }}
              onClick={handleAcceptAll}
              className="h-[38px] rounded-full bg-[#007de4] text-white text-[14px] font-medium shadow-[0_4px_12px_rgba(0,125,228,0.25)]"
            >
              Принять все
            </motion.button>
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
