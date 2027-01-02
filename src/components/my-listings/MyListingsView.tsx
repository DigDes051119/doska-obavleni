"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Archive, Trash2, CheckCircle2, Pencil, Eye, Phone, BarChart3 } from "lucide-react";
import { UiconEnvelope, UiconPlus, UiconSparkles } from "@/components/ui/Uicons";
import { MyListingsSkeleton } from "@/components/ui/Skeletons";
import { InAppBrowserAuth } from "@/components/auth/InAppBrowserAuth";
import { LimitReachedModal } from "@/components/profile/LimitReachedModal";
import { StoryCardModal } from "@/components/board/StoryCardModal";
import { createClient } from "@/lib/supabase/client";
import { toCdnImageUrl } from "@/lib/storage/cdn";
import type { ListingStatus, ListingWithDetails } from "@/types/database";

type StatusFilter = "all" | ListingStatus;

const STATUS_TABS: { id: StatusFilter; label: string }[] = [
  { id: "all", label: "Все" },
  { id: "active", label: "Активные" },
  { id: "draft", label: "Черновики" },
  { id: "archived", label: "Архив" },
];

export function MyListingsView() {
  const router = useRouter();
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [listings, setListings] = useState<ListingWithDetails[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(true);
  const [limitMessage, setLimitMessage] = useState<string | null>(null);
  const [storyListing, setStoryListing] = useState<ListingWithDetails | null>(null);
  const [visibleCount, setVisibleCount] = useState(24);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setIsLoading(true);
      try {
        const params = new URLSearchParams();
        if (statusFilter !== "all") params.set("status", statusFilter);
        const res = await fetch(`/api/my-listings?${params.toString()}`);
        if (res.status === 401) {
          if (!cancelled) {
            setIsAuthenticated(false);
            setListings([]);
          }
        } else if (res.ok) {
          const json = await res.json();
          if (!cancelled) {
            setIsAuthenticated(true);
            setListings(json.listings ?? []);
          }
        }
      } catch {
        // Ignore network errors
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [statusFilter]);

  async function handleGoogleLogin() {
    const supabase = createClient();
    await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/api/auth/callback`,
      },
    });
  }

  async function updateStatus(id: string, status: ListingStatus) {
    const res = await fetch(`/api/listings/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      setListings((prev) =>
        prev.map((item) => (item.id === id ? { ...item, status } : item))
      );
    } else if (res.status === 403) {
      const json = await res.json().catch(() => ({}));
      setLimitMessage(
        json.error ||
          "На тарифе Free редактирование и изменение статуса недоступно. Перейдите на Pro или Max."
      );
    }
  }

  async function deleteListing(id: string) {
    const res = await fetch(`/api/listings/${id}`, { method: "DELETE" });
    if (res.ok) {
      setListings((prev) => prev.filter((item) => item.id !== id));
    }
  }

  const visible =
    statusFilter === "all"
      ? listings
      : listings.filter((item) => item.status === statusFilter);
  const pagedVisible = visible.slice(0, visibleCount);

  return (
    <div className="min-h-dvh pb-[156px] md:pb-[48px]">
      {/* Top Header */}
      <header className="sticky top-0 md:top-[80px] z-30 px-[19px] md:px-[36px] pt-[19px] pb-[12px] md:py-[14px] bg-[#e9f0fb]/85 backdrop-blur-md">
        <div className="max-w-[1160px] mx-auto">
          {/* Status Segmented Control + Pro Analytics button */}
          <div className="max-w-[600px] flex items-center gap-[8px] md:gap-[12px]">
            <div className="flex-1 min-w-0 h-[45px] md:h-[52px] bg-white rounded-full p-[4px] md:p-[5px] flex items-center relative shadow-[0_2px_10px_rgba(0,30,80,0.04)]">
              {STATUS_TABS.map((tab) => {
                const isActive = statusFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setStatusFilter(tab.id)}
                    className={`relative flex-1 h-full rounded-full text-[14px] md:text-[16px] font-medium whitespace-nowrap transition-colors z-10 px-[4px] ${
                      isActive ? "text-[#007de4]" : "text-[#323232]"
                    }`}
                  >
                    {isActive && (
                      <motion.div
                        layoutId="my-listings-status-pill"
                        transition={{ type: "spring", stiffness: 450, damping: 34 }}
                        className="absolute inset-0 bg-[#deeaff] rounded-full -z-10"
                      />
                    )}
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <motion.button
              type="button"
              whileTap={{ scale: 0.92 }}
              onClick={() => router.push("/my-listings/analytics")}
              aria-label="Аналитика объявлений"
              title="Аналитика объявлений (Pro)"
              className="size-[45px] md:size-[52px] rounded-full bg-white text-[#007de4] flex items-center justify-center shadow-[0_2px_10px_rgba(0,30,80,0.04)] shrink-0 hover:bg-[#f4f8ff] transition-colors"
            >
              <BarChart3 className="size-[20px]" strokeWidth={1.85} />
            </motion.button>
          </div>
        </div>
      </header>

      {/* Listings */}
      <main className="max-w-[1160px] mx-auto px-[19px] md:px-[36px] pt-[4px] md:pt-[8px] space-y-[10px]">
        {isLoading && <MyListingsSkeleton />}

        {!isLoading && !isAuthenticated && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.22, ease: [0.32, 0.72, 0, 1] }}
            className="bg-white rounded-[28px] p-[24px] text-center space-y-[16px] shadow-[0_2px_12px_rgba(0,30,80,0.03)] max-w-[440px] mx-auto mt-[12px]"
          >
            <img
              src="/illustrations/empty-profile.jpg"
              alt="Войдите в аккаунт"
              className="size-[128px] mx-auto object-contain rounded-[20px]"
            />
            <div className="space-y-[6px]">
              <p className="text-[19px] font-semibold text-[#323232]">
                Войдите в аккаунт
              </p>
              <p className="text-[15px] text-[#8a94a6] leading-[1.4]">
                Авторизуйтесь через Gmail, чтобы просматривать и размещать свои объявления и услуги
              </p>
            </div>
            <motion.button
              type="button"
              whileTap={{ scale: 0.96 }}
              onClick={handleGoogleLogin}
              className="w-full h-[48px] rounded-full bg-[#007de4] text-white text-[16px] font-medium flex items-center justify-center gap-[8px] shadow-[0_4px_14px_rgba(0,125,228,0.28)]"
            >
              <UiconEnvelope className="size-[17px]" />
              Войти через Google
            </motion.button>

            <InAppBrowserAuth nextPath="/my-listings" />
          </motion.div>
        )}

        {!isLoading && isAuthenticated && visible.length === 0 && (
          <div className="bg-white rounded-[28px] p-[28px] text-center space-y-[12px] shadow-[0_2px_12px_rgba(0,30,80,0.03)] max-w-[440px] mx-auto mt-[12px]">
            <img
              src="/illustrations/empty-my-listings.jpg"
              alt="Пока нет объявлений"
              className="size-[136px] mx-auto object-contain rounded-[20px]"
            />
            <div className="space-y-[4px]">
              <p className="text-[18px] font-semibold text-[#323232]">
                Пока нет объявлений
              </p>
              <p className="text-[14px] text-[#8a94a6]">
                Нажмите «Добавить», чтобы разместить товар или услугу
              </p>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-[10px] md:gap-[18px]">
        {pagedVisible.map((item) => (
          <motion.div
            key={item.id}
            initial={{ opacity: 0, filter: "blur(6px)" }}
            animate={{ opacity: 1, filter: "blur(0px)" }}
            transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
            className="bg-white rounded-[24px] p-[12px] md:p-[16px] flex flex-col gap-[10px] md:gap-[14px] shadow-[0_2px_12px_rgba(0,30,80,0.03)]"
          >
            <div className="flex gap-[12px] items-center">
              <div className="size-[76px] rounded-[18px] overflow-hidden bg-[#f0f4fa] shrink-0">
                <img
                  src={
                    item.images?.[0]
                      ? toCdnImageUrl(item.images[0])
                      : "https://images.unsplash.com/photo-1519689680058-324335c77eba?w=300&q=80"
                  }
                  alt={item.title}
                  className="size-full object-cover"
                />
              </div>

              <div className="flex-1 min-w-0 flex flex-col gap-[4px]">
                <div className="flex items-center justify-between gap-[6px]">
                  <span className="text-[17px] font-medium text-[#323232] truncate">
                    {item.title}
                  </span>
                  <span className="text-[13px] font-medium px-[8px] py-[3px] rounded-full bg-[#deeaff] text-[#007de4] shrink-0">
                    {item.status === "active"
                      ? "Активно"
                      : item.status === "draft"
                      ? "Черновик"
                      : "Архив"}
                  </span>
                </div>
                <p className="text-[17px] font-semibold text-[#323232] flex items-center gap-[3px]">
                  {item.price !== null ? (
                    <>
                      <span>{new Intl.NumberFormat("ru-RU").format(item.price)}</span>
                      {item.currency === "USD" ? (
                        <span>$</span>
                      ) : (
                        <img
                          src="/figma/90fcb.svg"
                          alt="сом"
                          className="h-[12px] w-[8px] object-contain"
                        />
                      )}
                    </>
                  ) : (
                    "Договорная"
                  )}
                </p>
                {((item.views_count ?? 0) > 0 || (item.contact_clicks ?? 0) > 0) && (
                  <div className="flex items-center gap-[10px] text-[13px] text-[#8a94a6] mt-[4px]">
                    <span className="inline-flex items-center gap-[4px]">
                      <Eye className="size-[14px]" />
                      {item.views_count ?? 0}
                    </span>
                    <span className="inline-flex items-center gap-[4px]">
                      <Phone className="size-[14px]" />
                      {item.contact_clicks ?? 0}
                    </span>
                  </div>
                )}
              </div>
            </div>

            <div className="grid grid-cols-4 gap-[6px] md:gap-[8px] pt-[8px] md:pt-[12px] border-t border-[#f0f4fa]">
              <button
                type="button"
                onClick={() => router.push(`/my-listings/${item.id}/edit`)}
                className="h-[34px] md:h-[42px] px-[6px] md:px-[10px] rounded-[12px] bg-[#deeaff] text-[#007de4] text-[13px] font-medium flex items-center justify-center gap-[4px] active:scale-95 transition-transform"
              >
                <Pencil className="size-[16px] shrink-0" />
                <span className="truncate">Изменить</span>
              </button>
              <button
                type="button"
                onClick={() => setStoryListing(item)}
                title="Скачать карточку для Instagram Stories (9:16)"
                className="h-[34px] md:h-[42px] px-[6px] md:px-[10px] rounded-[12px] bg-[#f4f0ff] text-[#6d28d9] text-[13px] font-medium flex items-center justify-center gap-[4px] active:scale-95 transition-transform"
              >
                <UiconSparkles className="size-[16px] shrink-0" />
                <span className="truncate">Stories</span>
              </button>
              {item.status !== "active" ? (
                <button
                  type="button"
                  onClick={() => updateStatus(item.id, "active")}
                  className="h-[34px] md:h-[42px] px-[6px] md:px-[10px] rounded-[12px] bg-[#e8f8ee] text-[#15803d] text-[13px] font-medium flex items-center justify-center gap-[4px] active:scale-95 transition-transform"
                >
                  <CheckCircle2 className="size-[16px] shrink-0" />
                  <span className="truncate">Актив</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => updateStatus(item.id, "archived")}
                  className="h-[34px] md:h-[42px] px-[6px] md:px-[10px] rounded-[12px] bg-[#f0f4fa] text-[#5e6a7d] text-[13px] font-medium flex items-center justify-center gap-[4px] active:scale-95 transition-transform"
                >
                  <Archive className="size-[16px] shrink-0" />
                  <span className="truncate">Архив</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => deleteListing(item.id)}
                aria-label="Удалить объявление"
                className="h-[34px] md:h-[42px] px-[6px] md:px-[10px] rounded-[12px] bg-red-50 text-red-500 text-[13px] font-medium flex items-center justify-center gap-[4px] active:scale-95 transition-transform"
              >
                <Trash2 className="size-[16px] shrink-0" />
                <span className="truncate">Удалить</span>
              </button>
            </div>
          </motion.div>
        ))}
        </div>
        {visible.length > visibleCount && (
          <div className="flex justify-center pt-[10px]">
            <button
              type="button"
              onClick={() => setVisibleCount((prev) => prev + 24)}
              className="h-[44px] px-[26px] rounded-full bg-white text-[#007de4] text-[15px] font-semibold shadow-[0_2px_10px_rgba(0,30,80,0.06)] hover:bg-[#f4f8ff] active:scale-[0.98] transition-all"
            >
              Показать ещё ({visible.length - visibleCount})
            </button>
          </div>
        )}
      </main>

      {/* Floating Add Button above BottomNav on mobile, bottom-right on desktop */}
      {isAuthenticated && (
        <motion.button
          type="button"
          whileTap={{ scale: 0.94 }}
          onClick={() => router.push("/my-listings/new")}
          className="fixed bottom-[92px] left-1/2 -translate-x-1/2 md:left-auto md:translate-x-0 md:right-[36px] md:bottom-[32px] z-30 h-[46px] md:h-[52px] px-[22px] md:px-[26px] rounded-full bg-[#007de4] hover:bg-[#006ecc] text-white text-[16px] font-medium flex items-center gap-[6px] md:gap-[8px] shadow-[0_6px_20px_rgba(0,125,228,0.32)] transition-colors"
        >
          <UiconPlus className="size-[18px]" />
          Добавить
        </motion.button>
      )}

      <StoryCardModal
        listing={storyListing}
        onClose={() => setStoryListing(null)}
      />

      <LimitReachedModal
        isOpen={Boolean(limitMessage)}
        message={limitMessage ?? ""}
        onClose={() => setLimitMessage(null)}
      />
    </div>
  );
}
