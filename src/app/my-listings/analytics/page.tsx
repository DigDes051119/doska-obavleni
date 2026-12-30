"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  BarChart3,
  Crown,
  Eye,
  Lightbulb,
  Loader2,
  MousePointerClick,
  Phone,
  RefreshCw,
  Users,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { toCdnImageUrl } from "@/lib/storage/cdn";
import { UiconEnvelope } from "@/components/ui/Uicons";

interface Bucket {
  name: string;
  count: number;
}

interface ListingStat {
  id: string;
  title: string;
  type: "ad" | "service";
  status: "active" | "draft" | "archived";
  price: number | null;
  currency: string;
  image: string | null;
  categoryName: string | null;
  views: number;
  clicks: number;
  ctr: number;
  visits30d: number;
  photosCount: number;
}

interface AnalyticsPayload {
  locked: boolean;
  plan: string;
  summary: {
    totalListings: number;
    activeListings?: number;
    totalViews: number;
    totalClicks: number;
    ctr?: number;
    uniqueVisitors30d?: number;
    pageviews30d?: number;
    profileVisits30d?: number;
  };
  dailyVisits?: { label: string; visitors: number; views: number }[];
  devices?: Bucket[];
  referrers?: Bucket[];
  listings?: ListingStat[];
  tips?: string[];
}

const DEVICE_LABELS: Record<string, string> = {
  mobile: "Телефон",
  tablet: "Планшет",
  desktop: "Компьютер",
};

function BarSection({
  title,
  items,
  labelMap,
}: {
  title: string;
  items: Bucket[];
  labelMap?: Record<string, string>;
}) {
  if (items.length === 0) return null;
  const max = items[0]?.count || 1;
  return (
    <section className="bg-white rounded-[24px] p-[16px] space-y-[10px] shadow-[0_2px_12px_rgba(0,30,80,0.03)]">
      <h2 className="text-[16px] font-semibold text-[#323232]">{title}</h2>
      <div className="space-y-[8px]">
        {items.map((item) => (
          <div key={item.name} className="space-y-[3px]">
            <div className="flex items-center justify-between gap-[8px] text-[14px]">
              <span className="text-[#323232] truncate">
                {labelMap?.[item.name] ?? item.name}
              </span>
              <span className="font-semibold text-[#007de4] shrink-0">
                {item.count}
              </span>
            </div>
            <div className="h-[6px] w-full rounded-full bg-[#f0f4fa] overflow-hidden">
              <div
                style={{ width: `${Math.max(8, Math.round((item.count / max) * 100))}%` }}
                className="h-full rounded-full bg-[#007de4]"
              />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

export default function MyListingsAnalyticsPage() {
  const router = useRouter();
  const [data, setData] = useState<AnalyticsPayload | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [unauth, setUnauth] = useState(false);

  const loadAnalytics = useCallback(async (isManual = false) => {
    if (isManual) setIsRefreshing(true);
    else setIsLoading(true);
    try {
      const res = await fetch("/api/my-listings/analytics", { cache: "no-store" });
      if (res.status === 401) {
        setUnauth(true);
        setData(null);
        return;
      }
      if (res.ok) {
        const json = (await res.json()) as AnalyticsPayload;
        setUnauth(false);
        setData(json);
      }
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadAnalytics(false);
  }, [loadAnalytics]);

  async function handleGoogleLogin() {
    const supabase = createClient();
    await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/api/auth/callback`,
      },
    });
  }

  function handleBack() {
    if (typeof window !== "undefined" && window.history.length > 1) {
      router.back();
    } else {
      router.push("/my-listings");
    }
  }

  const maxViews = Math.max(1, ...(data?.listings ?? []).map((l) => l.views));

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
      className="min-h-dvh pb-[48px]"
    >
      <header className="sticky top-0 z-30 px-[19px] md:px-[36px] pt-[19px] pb-[12px] bg-[#e9f0fb]/85 backdrop-blur-md">
        <div className="max-w-[980px] mx-auto flex items-center justify-between gap-[10px]">
          <div className="flex items-center gap-[12px] min-w-0">
            <motion.button
              type="button"
              whileTap={{ scale: 0.92 }}
              onClick={handleBack}
              aria-label="Назад"
              className="size-[45px] rounded-full bg-white flex items-center justify-center text-[#323232] shadow-[0_2px_10px_rgba(0,30,80,0.06)] shrink-0"
            >
              <ArrowLeft className="size-[20px]" strokeWidth={1.85} />
            </motion.button>
            <div className="min-w-0">
              <h1 className="text-[20px] font-semibold text-[#323232] leading-tight truncate">
                Аналитика
              </h1>
              <p className="text-[14px] text-[#8a94a6] truncate">
                {data && !data.locked
                  ? `Тариф ${data.plan.toUpperCase()} · последние 30 дней`
                  : "Просмотры и переходы"}
              </p>
            </div>
          </div>

          <motion.button
            type="button"
            whileTap={{ scale: 0.92 }}
            onClick={() => void loadAnalytics(true)}
            disabled={isRefreshing || isLoading}
            aria-label="Обновить аналитику"
            className="size-[45px] rounded-full bg-white flex items-center justify-center text-[#007de4] shadow-[0_2px_10px_rgba(0,30,80,0.06)] shrink-0 disabled:opacity-60"
          >
            <RefreshCw className={`size-[20px] ${isRefreshing ? "animate-spin" : ""}`} />
          </motion.button>
        </div>
      </header>

      <main className="max-w-[1040px] mx-auto px-[19px] md:px-[36px] pt-[4px] md:pt-[10px] space-y-[12px] md:space-y-[18px]">
        {isLoading && (
          <div className="py-[56px] flex justify-center">
            <Loader2 className="size-[26px] animate-spin text-[#007de4]" />
          </div>
        )}

        {!isLoading && unauth && (
          <div className="bg-white rounded-[28px] p-[24px] text-center space-y-[14px] shadow-[0_2px_12px_rgba(0,30,80,0.03)]">
            <div className="size-[52px] mx-auto rounded-full bg-[#deeaff] text-[#007de4] flex items-center justify-center">
              <BarChart3 className="size-[24px]" />
            </div>
            <div className="space-y-[4px]">
              <h2 className="text-[19px] font-semibold text-[#323232]">
                Войдите в аккаунт
              </h2>
              <p className="text-[15px] text-[#8a94a6]">
                Авторизуйтесь, чтобы смотреть статистику своих объявлений
              </p>
            </div>
            <motion.button
              type="button"
              whileTap={{ scale: 0.96 }}
              onClick={handleGoogleLogin}
              className="w-full h-[46px] rounded-full bg-[#007de4] text-white text-[16px] font-medium flex items-center justify-center gap-[8px]"
            >
              <UiconEnvelope className="size-[16px]" />
              Войти через Google
            </motion.button>
          </div>
        )}

        {!isLoading && !unauth && data?.locked && (
          <div className="bg-white rounded-[28px] p-[22px] space-y-[16px] shadow-[0_4px_18px_rgba(0,30,80,0.05)]">
            <div className="flex items-center gap-[12px]">
              <div className="size-[46px] rounded-full bg-[#deeaff] text-[#007de4] flex items-center justify-center shrink-0">
                <Crown className="size-[22px]" />
              </div>
              <div>
                <h2 className="text-[19px] font-semibold text-[#323232]">
                  Аналитика доступна в Pro
                </h2>
                <p className="text-[14px] text-[#8a94a6]">
                  Ваш текущий тариф: Free
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-[8px]">
              <div className="rounded-[18px] bg-[#f7faff] p-[12px]">
                <p className="text-[22px] font-semibold text-[#323232] leading-none">
                  {data.summary.totalViews}
                </p>
                <p className="text-[13px] text-[#8a94a6] mt-[4px]">
                  Всего просмотров
                </p>
              </div>
              <div className="rounded-[18px] bg-[#f7faff] p-[12px]">
                <p className="text-[22px] font-semibold text-[#323232] leading-none">
                  {data.summary.totalClicks}
                </p>
                <p className="text-[13px] text-[#8a94a6] mt-[4px]">
                  Клики в контакты
                </p>
              </div>
            </div>

            <div className="space-y-[8px] text-[15px] text-[#4a5568]">
              <p className="font-semibold text-[#323232]">Что откроется на Pro и Max:</p>
              <ul className="space-y-[6px] list-disc pl-[18px]">
                <li>Просмотры, клики в контакты и CTR по каждому объявлению</li>
                <li>График посещаемости за последние 7 дней</li>
                <li>Устройства покупателей и источники переходов (Instagram, Threads и др.)</li>
                <li>Персональные советы, как увеличить заявки</li>
              </ul>
            </div>

            <Link
              href="/tariffs"
              className="w-full h-[46px] rounded-full bg-[#007de4] text-white text-[16px] font-medium flex items-center justify-center shadow-[0_4px_14px_rgba(0,125,228,0.28)]"
            >
              Подключить Pro (800 с / мес)
            </Link>
          </div>
        )}

        {!isLoading && !unauth && data && !data.locked && (
          <>
            {/* 4 KPI Cards */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-[10px] md:gap-[16px]">
              <div className="bg-white rounded-[22px] p-[14px] shadow-[0_2px_12px_rgba(0,30,80,0.03)]">
                <div className="size-[38px] rounded-full bg-[#deeaff] text-[#007de4] flex items-center justify-center mb-[8px]">
                  <Eye className="size-[18px]" />
                </div>
                <p className="text-[24px] font-semibold text-[#323232] leading-none">
                  {data.summary.totalViews}
                </p>
                <p className="text-[14px] text-[#8a94a6] mt-[4px]">
                  Просмотров всего
                </p>
              </div>

              <div className="bg-white rounded-[22px] p-[14px] shadow-[0_2px_12px_rgba(0,30,80,0.03)]">
                <div className="size-[38px] rounded-full bg-[#deeaff] text-[#007de4] flex items-center justify-center mb-[8px]">
                  <Phone className="size-[18px]" />
                </div>
                <p className="text-[24px] font-semibold text-[#323232] leading-none">
                  {data.summary.totalClicks}
                </p>
                <p className="text-[14px] text-[#8a94a6] mt-[4px]">
                  Клики в контакты
                </p>
              </div>

              <div className="bg-white rounded-[22px] p-[14px] shadow-[0_2px_12px_rgba(0,30,80,0.03)]">
                <div className="size-[38px] rounded-full bg-[#e7f8ee] text-[#16a34a] flex items-center justify-center mb-[8px]">
                  <MousePointerClick className="size-[18px]" />
                </div>
                <p className="text-[24px] font-semibold text-[#323232] leading-none">
                  {data.summary.ctr ?? 0}%
                </p>
                <p className="text-[13.5px] text-[#8a94a6] mt-[4px]">
                  Конверсия (CTR)
                </p>
              </div>

              <div className="bg-white rounded-[22px] p-[14px] shadow-[0_2px_12px_rgba(0,30,80,0.03)]">
                <div className="size-[32px] rounded-full bg-[#deeaff] text-[#007de4] flex items-center justify-center mb-[8px]">
                  <Users className="size-[16px]" />
                </div>
                <p className="text-[24px] font-semibold text-[#323232] leading-none">
                  {data.summary.uniqueVisitors30d ?? 0}
                </p>
                <p className="text-[13.5px] text-[#8a94a6] mt-[4px]">
                  Посетителей (30 дн.)
                </p>
              </div>
            </div>

            {/* 7-day Visits Chart */}
            {data.dailyVisits && (
              <section className="bg-white rounded-[24px] p-[16px] space-y-[12px] shadow-[0_2px_12px_rgba(0,30,80,0.03)]">
                <div className="flex items-center justify-between gap-[8px]">
                  <h2 className="text-[16px] font-semibold text-[#323232]">
                    Посещаемость за 7 дней
                  </h2>
                  <span className="text-[13px] text-[#8a94a6]">
                    профиль: {data.summary.profileVisits30d ?? 0}
                  </span>
                </div>
                <div className="h-[92px] flex items-end justify-between gap-[6px]">
                  {data.dailyVisits.map((day) => {
                    const maxDay = Math.max(
                      1,
                      ...data.dailyVisits!.map((d) => d.views)
                    );
                    const pct = Math.max(10, Math.round((day.views / maxDay) * 100));
                    return (
                      <div
                        key={day.label}
                        className="flex-1 h-full flex flex-col items-center justify-end gap-[4px]"
                      >
                        <span className="text-[12px] font-semibold text-[#007de4]">
                          {day.views}
                        </span>
                        <div className="w-full max-w-[26px] h-[54px] rounded-full bg-[#f0f4fa] flex items-end overflow-hidden">
                          <div
                            style={{ height: `${pct}%` }}
                            className="w-full rounded-full bg-[#007de4]"
                          />
                        </div>
                        <span className="text-[11.5px] text-[#8a94a6]">
                          {day.label}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            {/* Smart Tips */}
            {data.tips && data.tips.length > 0 && (
              <section className="bg-white rounded-[24px] p-[16px] space-y-[8px] shadow-[0_2px_12px_rgba(0,30,80,0.03)]">
                <h2 className="text-[16px] font-semibold text-[#323232] flex items-center gap-[6px]">
                  <Lightbulb className="size-[15px] text-[#007de4]" />
                  Как получить больше заявок
                </h2>
                <ul className="space-y-[6px] text-[14.5px] text-[#4a5568] leading-[1.4]">
                  {data.tips.map((tip) => (
                    <li key={tip} className="bg-[#f7faff] rounded-[14px] px-[12px] py-[8px]">
                      {tip}
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {/* Per-listing Breakdown */}
            <section className="space-y-[8px]">
              <h2 className="px-[4px] text-[14px] font-semibold text-[#8a94a6] uppercase tracking-wider">
                По каждому объявлению ({data.listings?.length ?? 0})
              </h2>
              {(data.listings ?? []).length === 0 ? (
                <div className="bg-white rounded-[24px] p-[20px] text-center text-[15px] text-[#8a94a6] shadow-[0_2px_12px_rgba(0,30,80,0.03)]">
                  Пока нет объявлений для анализа
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-[8px] md:gap-[12px]">
                  {(data.listings ?? []).map((item) => {
                    const barPct = Math.max(
                      4,
                      Math.round((item.views / maxViews) * 100)
                    );
                    return (
                      <Link
                        key={item.id}
                        href={`/listings/${item.id}`}
                        className="block bg-white rounded-[22px] p-[12px] space-y-[8px] shadow-[0_2px_12px_rgba(0,30,80,0.03)]"
                      >
                        <div className="flex items-center gap-[10px]">
                          <div className="size-[52px] rounded-[14px] overflow-hidden bg-[#f0f4fa] shrink-0">
                            {item.image && (
                              <img
                                src={toCdnImageUrl(item.image)}
                                alt={item.title}
                                className="size-full object-cover"
                              />
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-[6px]">
                              <p className="text-[16px] font-medium text-[#323232] truncate">
                                {item.title}
                              </p>
                              <span className="text-[12px] font-medium px-[7px] py-[2px] rounded-full bg-[#deeaff] text-[#007de4] shrink-0">
                                {item.status === "active"
                                  ? "Активно"
                                  : item.status === "draft"
                                    ? "Черновик"
                                    : "Архив"}
                              </span>
                            </div>
                            <p className="text-[13px] text-[#8a94a6] truncate">
                              {item.categoryName || (item.type === "service" ? "Услуга" : "Товар")}
                            </p>
                          </div>
                        </div>

                        <div className="grid grid-cols-3 gap-[6px] text-center">
                          <div className="rounded-[12px] bg-[#f7faff] py-[6px]">
                            <p className="text-[15px] font-semibold text-[#323232] leading-none">
                              {item.views}
                            </p>
                            <p className="text-[12px] text-[#8a94a6] mt-[2px]">
                              Просмотры
                            </p>
                          </div>
                          <div className="rounded-[12px] bg-[#f7faff] py-[6px]">
                            <p className="text-[15px] font-semibold text-[#323232] leading-none">
                              {item.clicks}
                            </p>
                            <p className="text-[12px] text-[#8a94a6] mt-[2px]">
                              Клики
                            </p>
                          </div>
                          <div className="rounded-[12px] bg-[#f7faff] py-[6px]">
                            <p className="text-[15px] font-semibold text-[#007de4] leading-none">
                              {item.ctr}%
                            </p>
                            <p className="text-[12px] text-[#8a94a6] mt-[2px]">
                              CTR
                            </p>
                          </div>
                        </div>

                        <div className="h-[5px] w-full rounded-full bg-[#f0f4fa] overflow-hidden">
                          <div
                            style={{ width: `${barPct}%` }}
                            className="h-full rounded-full bg-[#007de4]"
                          />
                        </div>
                      </Link>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Audience Breakdown */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-[12px]">
              <BarSection
                title="Устройства покупателей (30 дн.)"
                items={data.devices ?? []}
                labelMap={DEVICE_LABELS}
              />
              <BarSection
                title="Откуда переходят (30 дн.)"
                items={data.referrers ?? []}
              />
            </div>
          </>
        )}
      </main>
    </motion.div>
  );
}
