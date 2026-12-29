"use client";

import { useState, useEffect, useCallback } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  UiconBellRing,
  UiconCheckCircle,
  UiconCross,
  UiconSparkles,
  UiconSpinner,
  UiconTrash,
} from "@/components/ui/Uicons";
import { SEO_CATEGORIES } from "@/lib/seo";
import { AGE_GROUPS, getAgeGroupLabel } from "@/lib/listing-features";
import { getOrCreateVisitorId } from "@/lib/favorites";
import {
  getPushUiState,
  subscribeToPush,
  isPushApiSupported,
} from "@/lib/push-client";
import type { ListingType } from "@/types/database";

export interface ProductRadarItem {
  id: string;
  query: string;
  listing_type: ListingType;
  category_id: number | null;
  max_price: number | null;
  age_group: string | null;
  notify_push: boolean;
  notify_email: string | null;
  matches_count: number;
  created_at: string;
}

interface ProductRadarModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultQuery?: string;
  defaultType?: ListingType;
  defaultCategoryId?: number | null;
  defaultAgeGroup?: string | null;
  onRadarsChanged?: (count: number) => void;
}

async function getCurrentPushEndpoint(): Promise<string | null> {
  if (!isPushApiSupported()) return null;
  try {
    const reg =
      (await navigator.serviceWorker.getRegistration("/sw.js")) ||
      (await navigator.serviceWorker.ready);
    const sub = await reg.pushManager.getSubscription();
    return sub?.endpoint ?? null;
  } catch {
    return null;
  }
}

export function ProductRadarModal({
  isOpen,
  onClose,
  defaultQuery = "",
  defaultType = "ad",
  defaultCategoryId = null,
  defaultAgeGroup = null,
  onRadarsChanged,
}: ProductRadarModalProps) {
  const [query, setQuery] = useState(defaultQuery);
  const [listingType, setListingType] = useState<ListingType>(defaultType);
  const [categoryId, setCategoryId] = useState<string>(
    defaultCategoryId ? String(defaultCategoryId) : ""
  );
  const [maxPrice, setMaxPrice] = useState("");
  const [ageGroup, setAgeGroup] = useState<string>(defaultAgeGroup ?? "");
  const [notifyPush, setNotifyPush] = useState(true);
  const [notifyEmail, setNotifyEmail] = useState("");
  const [radars, setRadars] = useState<ProductRadarItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const loadRadars = useCallback(async () => {
    setIsLoading(true);
    try {
      const visitorId = getOrCreateVisitorId();
      const res = await fetch(
        `/api/radars?visitor_id=${encodeURIComponent(visitorId)}`,
        { cache: "no-store" }
      );
      if (res.ok) {
        const json = await res.json();
        const list = Array.isArray(json.radars)
          ? (json.radars as ProductRadarItem[])
          : [];
        setRadars(list);
        onRadarsChanged?.(list.length);
      }
    } catch {
      // Ignore network errors
    } finally {
      setIsLoading(false);
    }
  }, [onRadarsChanged]);

  useEffect(() => {
    if (!isOpen) return;
    setQuery(defaultQuery);
    setListingType(defaultType);
    setCategoryId(defaultCategoryId ? String(defaultCategoryId) : "");
    setAgeGroup(defaultAgeGroup ?? "");
    setError(null);
    setSuccessMsg(null);
    void loadRadars();
  }, [
    isOpen,
    defaultQuery,
    defaultType,
    defaultCategoryId,
    defaultAgeGroup,
    loadRadars,
  ]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);

    if (query.trim().length < 2) {
      setError("Введите название товара или услуги (минимум 2 символа)");
      return;
    }

    setIsSubmitting(true);
    try {
      let pushEndpoint: string | null = null;
      if (notifyPush && isPushApiSupported()) {
        const state = await getPushUiState();
        if (state === "subscribed") {
          pushEndpoint = await getCurrentPushEndpoint();
        } else if (state === "unsubscribed") {
          const subRes = await subscribeToPush("parent");
          if (subRes.ok) {
            pushEndpoint = await getCurrentPushEndpoint();
          }
        }
      }

      const visitorId = getOrCreateVisitorId();
      const parsedPrice = maxPrice.trim() ? Number(maxPrice) : null;

      const res = await fetch("/api/radars", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          query: query.trim(),
          listing_type: listingType,
          category_id: categoryId ? Number(categoryId) : null,
          max_price:
            parsedPrice !== null && Number.isFinite(parsedPrice) && parsedPrice >= 0
              ? parsedPrice
              : null,
          age_group: ageGroup || null,
          visitor_id: visitorId,
          notify_push: notifyPush,
          notify_email: notifyEmail.trim() || null,
          push_endpoint: pushEndpoint,
        }),
      });

      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(json.error || "Не удалось создать радар");
        return;
      }

      setQuery("");
      setMaxPrice("");
      setSuccessMsg(
        "Радар включён! Мы сообщим, как только появится подходящее объявление."
      );
      await loadRadars();
    } catch {
      setError("Ошибка сети. Попробуйте ещё раз.");
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleDelete(id: string) {
    const visitorId = getOrCreateVisitorId();
    const res = await fetch(
      `/api/radars/${id}?visitor_id=${encodeURIComponent(visitorId)}`,
      { method: "DELETE" }
    );
    if (res.ok) {
      setRadars((prev) => {
        const next = prev.filter((r) => r.id !== id);
        onRadarsChanged?.(next.length);
        return next;
      });
    }
  }

  if (typeof document === "undefined") return null;

  const availableCategories = SEO_CATEGORIES.filter(
    (c) => c.type === listingType
  );

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/30 backdrop-blur-[3px] z-[110]"
          />
          <motion.div
            initial={{ y: "100%", opacity: 0.9 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: "100%", opacity: 0.9 }}
            transition={{ type: "spring", stiffness: 360, damping: 32 }}
            className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[430px] md:bottom-auto md:top-1/2 md:-translate-y-1/2 md:max-w-[480px] md:rounded-[28px] max-h-[90dvh] bg-white rounded-t-[28px] z-[110] flex flex-col overflow-hidden shadow-2xl"
          >
            <div className="md:hidden pt-[10px] pb-[4px] flex justify-center shrink-0">
              <div className="w-[36px] h-[4px] bg-[#e2e8f0] rounded-full" />
            </div>

            <div className="px-[20px] pt-[12px] md:pt-[20px] pb-[12px] flex items-center justify-between border-b border-[#f0f4fa] shrink-0">
              <div className="flex items-center gap-[10px]">
                <div className="size-[36px] rounded-full bg-[#deeaff] text-[#007de4] flex items-center justify-center shrink-0">
                  <UiconBellRing className="size-[18px]" />
                </div>
                <div>
                  <h2 className="text-[19px] font-semibold text-[#323232] leading-tight">
                    Радар товара
                  </h2>
                  <p className="text-[13px] text-[#8a94a6]">
                    Сообщим, когда появится нужное объявление
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Закрыть"
                className="size-[34px] rounded-full bg-[#f0f4fa] flex items-center justify-center text-[#323232]"
              >
                <UiconCross className="size-[18px]" />
              </button>
            </div>

            <div className="overflow-y-auto no-scrollbar px-[20px] py-[16px] space-y-[18px]">
              <form onSubmit={handleSubmit} className="space-y-[12px]">
                {/* Type switch */}
                <div className="h-[40px] bg-[#f0f4fa] rounded-full p-[4px] flex items-center">
                  {(["ad", "service"] as const).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => {
                        setListingType(t);
                        setCategoryId("");
                      }}
                      className={`flex-1 h-full rounded-full text-[14px] font-medium transition-colors ${
                        listingType === t
                          ? "bg-white text-[#007de4] shadow-sm"
                          : "text-[#323232]"
                      }`}
                    >
                      {t === "ad" ? "Товар" : "Услуга"}
                    </button>
                  ))}
                </div>

                {/* Query */}
                <div>
                  <label className="text-[13px] font-medium text-[#8a94a6] block mb-[6px]">
                    Что ищете?
                  </label>
                  <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Напр.: коляска прогулочная, комбез 86"
                    maxLength={100}
                    className="w-full h-[46px] px-[16px] rounded-[16px] bg-[#f4f7fc] text-[15px] text-[#323232] placeholder:text-[#9aa4b5] focus:outline-none focus:ring-2 focus:ring-[#007de4]/30"
                  />
                </div>

                {/* Price & Category */}
                <div className="grid grid-cols-2 gap-[8px]">
                  <div>
                    <label className="text-[13px] font-medium text-[#8a94a6] block mb-[6px]">
                      Цена до (сом)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={maxPrice}
                      onChange={(e) => setMaxPrice(e.target.value)}
                      placeholder="Любая"
                      className="w-full h-[44px] px-[14px] rounded-[16px] bg-[#f4f7fc] text-[15px] text-[#323232] placeholder:text-[#9aa4b5] focus:outline-none focus:ring-2 focus:ring-[#007de4]/30"
                    />
                  </div>
                  <div>
                    <label className="text-[13px] font-medium text-[#8a94a6] block mb-[6px]">
                      Категория
                    </label>
                    <select
                      value={categoryId}
                      onChange={(e) => setCategoryId(e.target.value)}
                      className="w-full h-[44px] px-[12px] rounded-[16px] bg-[#f4f7fc] text-[14px] text-[#323232] focus:outline-none focus:ring-2 focus:ring-[#007de4]/30"
                    >
                      <option value="">Все</option>
                      {availableCategories.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Age group */}
                {listingType === "ad" && (
                  <div>
                    <label className="text-[13px] font-medium text-[#8a94a6] block mb-[6px]">
                      Возраст / размер
                    </label>
                    <select
                      value={ageGroup}
                      onChange={(e) => setAgeGroup(e.target.value)}
                      className="w-full h-[44px] px-[14px] rounded-[16px] bg-[#f4f7fc] text-[14px] text-[#323232] focus:outline-none focus:ring-2 focus:ring-[#007de4]/30"
                    >
                      <option value="">Любой возраст</option>
                      {AGE_GROUPS.filter((g) => g.id !== "all").map((g) => (
                        <option key={g.id} value={g.id}>
                          {g.label}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {/* Notification Channels */}
                <div className="bg-[#f4f7fc] rounded-[18px] p-[12px] space-y-[10px]">
                  <label className="flex items-center justify-between gap-[10px] cursor-pointer">
                    <div>
                      <p className="text-[14px] font-semibold text-[#323232]">
                        Push-уведомления в браузере / приложении
                      </p>
                      <p className="text-[12px] text-[#8a94a6]">
                        Прилетит сразу после публикации товара
                      </p>
                    </div>
                    <input
                      type="checkbox"
                      checked={notifyPush}
                      onChange={(e) => setNotifyPush(e.target.checked)}
                      className="size-[18px] accent-[#007de4] shrink-0"
                    />
                  </label>
                  <input
                    type="email"
                    value={notifyEmail}
                    onChange={(e) => setNotifyEmail(e.target.value)}
                    placeholder="Email для уведомлений (необязательно)"
                    className="w-full h-[40px] px-[14px] rounded-[12px] bg-white text-[14px] text-[#323232] placeholder:text-[#9aa4b5] focus:outline-none focus:ring-2 focus:ring-[#007de4]/30"
                  />
                </div>

                {error && (
                  <p className="text-[13.5px] text-red-500 px-[4px]">{error}</p>
                )}

                {successMsg && (
                  <div className="rounded-[16px] bg-[#e8f8ee] text-[#15803d] px-[14px] py-[10px] text-[13.5px] font-medium flex items-center gap-[8px]">
                    <UiconCheckCircle className="size-[17px] shrink-0" />
                    <span>{successMsg}</span>
                  </div>
                )}

                <motion.button
                  type="submit"
                  whileTap={{ scale: 0.97 }}
                  disabled={isSubmitting}
                  className="w-full h-[48px] rounded-full bg-[#007de4] text-white text-[16px] font-medium flex items-center justify-center gap-[8px] shadow-[0_4px_14px_rgba(0,125,228,0.28)] disabled:opacity-60"
                >
                  {isSubmitting ? (
                    <UiconSpinner className="size-[18px] animate-spin" />
                  ) : (
                    <UiconSparkles className="size-[17px]" />
                  )}
                  Запустить радар
                </motion.button>
              </form>

              {/* Saved Radars List */}
              <div className="space-y-[10px] pt-[6px] border-t border-[#f0f4fa]">
                <h3 className="text-[14px] font-semibold text-[#8a94a6] uppercase tracking-wider">
                  Мои активные радары ({radars.length})
                </h3>

                {isLoading ? (
                  <div className="py-[16px] flex justify-center">
                    <UiconSpinner className="size-[20px] text-[#007de4] animate-spin" />
                  </div>
                ) : radars.length === 0 ? (
                  <p className="text-[14px] text-[#8a94a6] py-[6px]">
                    Пока нет активных подписок. Создайте первую выше!
                  </p>
                ) : (
                  <div className="space-y-[8px]">
                    {radars.map((radar) => {
                      const catName = radar.category_id
                        ? SEO_CATEGORIES.find((c) => c.id === radar.category_id)
                            ?.name
                        : null;
                      const ageLbl = getAgeGroupLabel(radar.age_group, true);

                      return (
                        <div
                          key={radar.id}
                          className="rounded-[18px] bg-[#f4f7fc] px-[14px] py-[11px] flex items-center justify-between gap-[10px]"
                        >
                          <div className="min-w-0">
                            <p className="text-[15px] font-semibold text-[#323232] truncate">
                              «{radar.query}»
                            </p>
                            <div className="flex flex-wrap items-center gap-[6px] mt-[4px]">
                              {radar.max_price !== null && (
                                <span className="px-[7px] py-[2px] rounded-full bg-white text-[12px] font-medium text-[#007de4]">
                                  до{" "}
                                  {new Intl.NumberFormat("ru-RU").format(
                                    radar.max_price
                                  )}{" "}
                                  сом
                                </span>
                              )}
                              {catName && (
                                <span className="px-[7px] py-[2px] rounded-full bg-white text-[12px] font-medium text-[#5e6a7d]">
                                  {catName}
                                </span>
                              )}
                              {ageLbl && (
                                <span className="px-[7px] py-[2px] rounded-full bg-white text-[12px] font-medium text-[#5e6a7d]">
                                  {ageLbl}
                                </span>
                              )}
                              {radar.matches_count > 0 && (
                                <span className="px-[7px] py-[2px] rounded-full bg-[#e8f8ee] text-[12px] font-medium text-[#15803d]">
                                  Найдено: {radar.matches_count}
                                </span>
                              )}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleDelete(radar.id)}
                            aria-label="Удалить радар"
                            className="size-[34px] rounded-full bg-white text-[#8a94a6] hover:text-red-500 flex items-center justify-center shrink-0 transition-colors"
                          >
                            <UiconTrash className="size-[16px]" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>,
    document.body
  );
}
