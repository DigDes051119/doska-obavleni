"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Check, Lock } from "lucide-react";
import {
  COOKIE_CONSENT_EVENT,
  getCookieConsent,
  saveCookieConsent,
} from "@/lib/cookie-consent";

export function CookieSettingsCard() {
  const [analyticsEnabled, setAnalyticsEnabled] = useState(true);
  const [hasChoice, setHasChoice] = useState(false);
  const [savedLabel, setSavedLabel] = useState<string | null>(null);

  useEffect(() => {
    const sync = () => {
      const consent = getCookieConsent();
      setHasChoice(consent !== null);
      setAnalyticsEnabled(consent?.analytics !== false);
    };
    sync();
    window.addEventListener(COOKIE_CONSENT_EVENT, sync);
    return () => window.removeEventListener(COOKIE_CONSENT_EVENT, sync);
  }, []);

  function applyChoice(allowAnalytics: boolean) {
    saveCookieConsent(allowAnalytics);
    setAnalyticsEnabled(allowAnalytics);
    setHasChoice(true);
    setSavedLabel(allowAnalytics ? "Приняты все cookie" : "Только необходимые");
    setTimeout(() => setSavedLabel(null), 2500);
  }

  return (
    <section className="bg-white rounded-[26px] p-[18px] space-y-[14px] shadow-[0_2px_12px_rgba(0,30,80,0.04)]">
      <div className="flex items-center justify-between gap-[8px]">
        <h2 className="text-[18px] font-semibold text-[#323232]">
          Управление настройками
        </h2>
        <span className="px-[9px] py-[3px] rounded-full bg-[#deeaff] text-[#007de4] text-[13px] font-medium shrink-0">
          {savedLabel ? savedLabel : hasChoice ? "Сохранено" : "По умолчанию"}
        </span>
      </div>

      <div className="space-y-[10px]">
        <div className="flex items-center justify-between gap-[12px] p-[12px] rounded-[18px] bg-[#f7faff]">
          <div className="min-w-0">
            <p className="text-[15px] font-semibold text-[#323232] flex items-center gap-[5px]">
              <Lock className="size-[13px] text-[#007de4]" />
              Обязательные (технические)
            </p>
            <p className="text-[14px] text-[#8a94a6] mt-[2px] leading-[1.35]">
              Авторизация Supabase и сохранение вашего выбора
            </p>
          </div>
          <span className="px-[10px] py-[4px] rounded-full bg-white text-[13px] font-semibold text-[#007de4] shrink-0">
            Всегда
          </span>
        </div>

        <button
          type="button"
          onClick={() => applyChoice(!analyticsEnabled)}
          className="w-full text-left flex items-center justify-between gap-[12px] p-[12px] rounded-[18px] bg-[#f7faff] hover:bg-[#eef5ff] transition-colors"
        >
          <div className="min-w-0">
            <p className="text-[15px] font-semibold text-[#323232]">
              Аналитические (собственные)
            </p>
            <p className="text-[14px] text-[#8a94a6] mt-[2px] leading-[1.35]">
              Анонимный счётчик посещаемости без передачи рекламным сетям
            </p>
          </div>
          <div
            role="switch"
            aria-checked={analyticsEnabled}
            className={`w-[46px] h-[28px] rounded-full p-[3px] transition-colors shrink-0 flex items-center ${
              analyticsEnabled ? "bg-[#007de4] justify-end" : "bg-[#d1d9e6] justify-start"
            }`}
          >
            <span className="size-[22px] rounded-full bg-white shadow-sm block" />
          </div>
        </button>
      </div>

      <div className="grid grid-cols-2 gap-[8px]">
        <motion.button
          type="button"
          whileTap={{ scale: 0.96 }}
          onClick={() => applyChoice(true)}
          className="h-[42px] rounded-full bg-[#007de4] text-white text-[15px] font-medium flex items-center justify-center gap-[5px] shadow-[0_4px_12px_rgba(0,125,228,0.22)]"
        >
          {analyticsEnabled && hasChoice && <Check className="size-[14px]" />}
          Принять все
        </motion.button>
        <motion.button
          type="button"
          whileTap={{ scale: 0.96 }}
          onClick={() => applyChoice(false)}
          className="h-[42px] rounded-full bg-[#f0f4fa] text-[#323232] text-[15px] font-medium flex items-center justify-center gap-[5px]"
        >
          {!analyticsEnabled && hasChoice && <Check className="size-[14px]" />}
          Только нужные
        </motion.button>
      </div>
    </section>
  );
}
