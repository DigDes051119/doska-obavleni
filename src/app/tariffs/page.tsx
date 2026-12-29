"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { ArrowLeft, Check, ShieldCheck, Sparkles } from "lucide-react";
import { PLAN_CONFIGS } from "@/lib/plans";
import type { UserPlan } from "@/types/database";

export default function TariffsPage() {
  const router = useRouter();
  const [currentPlan, setCurrentPlan] = useState<UserPlan>("free");

  useEffect(() => {
    fetch("/api/profile")
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (json?.profile?.plan) {
          setCurrentPlan(json.profile.plan);
        }
      })
      .catch(() => {});
  }, []);

  const plans: UserPlan[] = ["free", "pro", "max"];

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
      className="min-h-dvh pb-[40px]"
    >
      <header className="sticky top-0 z-30 px-[19px] md:px-[36px] pt-[19px] pb-[12px] bg-[#e9f0fb]/85 backdrop-blur-md">
        <div className="max-w-[1020px] mx-auto flex items-center gap-[12px]">
          <motion.button
            type="button"
            whileTap={{ scale: 0.92 }}
            onClick={() => router.back()}
            aria-label="Назад"
            className="size-[45px] rounded-full bg-white flex items-center justify-center text-[#323232] shadow-[0_2px_10px_rgba(0,30,80,0.06)] shrink-0"
          >
            <ArrowLeft className="size-[20px]" strokeWidth={1.85} />
          </motion.button>
          <h1 className="text-[20px] font-semibold text-[#323232]">Тарифы</h1>
        </div>
      </header>

      <main className="max-w-[1060px] mx-auto px-[19px] md:px-[36px] pt-[4px] md:pt-[10px] grid grid-cols-1 md:grid-cols-3 gap-[12px] md:gap-[20px] items-stretch">
        {plans.map((planId) => {
          const cfg = PLAN_CONFIGS[planId];
          const isCurrent = currentPlan === planId;
          const isPopular = planId === "pro";

          return (
            <div
              key={planId}
              className={`bg-white rounded-[26px] p-[18px] md:p-[24px] flex flex-col justify-between gap-[12px] md:gap-[16px] shadow-[0_2px_12px_rgba(0,30,80,0.04)] ${
                isCurrent ? "ring-2 ring-[#007de4]" : ""
              }`}
            >
              <div className="space-y-[12px]">
              <div className="flex items-center justify-between gap-[8px]">
                <div className="flex items-center gap-[8px]">
                  <span className="text-[20px] font-semibold text-[#323232]">
                    {cfg.name}
                  </span>
                  {cfg.isVerified && (
                    <span className="inline-flex items-center gap-[4px] px-[8px] py-[2px] rounded-full bg-[#deeaff] text-[#007de4] text-[13px] font-medium">
                      <ShieldCheck className="size-[14px]" />
                      Проверен
                    </span>
                  )}
                  {isPopular && !isCurrent && (
                    <span className="inline-flex items-center gap-[3px] px-[8px] py-[2px] rounded-full bg-[#fef3c7] text-[#d97706] text-[13px] font-medium">
                      <Sparkles className="size-[14px]" />
                      Популярный
                    </span>
                  )}
                </div>
                <span className="text-[16px] font-semibold text-[#007de4]">
                  {cfg.priceLabel}
                </span>
              </div>

              <ul className="space-y-[7px]">
                {cfg.features.map((feat, i) => (
                  <li
                    key={i}
                    className="flex items-start gap-[8px] text-[15px] text-[#323232] leading-[1.35]"
                  >
                    <Check className="size-[16px] text-[#007de4] shrink-0 mt-[2px]" />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>
              </div>

              {isCurrent ? (
                <div className="w-full h-[42px] rounded-full bg-[#deeaff] text-[#007de4] text-[15px] font-medium flex items-center justify-center">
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
                  className="w-full h-[42px] rounded-full bg-[#007de4] text-white text-[15px] font-medium flex items-center justify-center shadow-[0_4px_12px_rgba(0,125,228,0.24)]"
                >
                  Купить {cfg.name}
                </a>
              )}
            </div>
          );
        })}
      </main>
    </motion.div>
  );
}
