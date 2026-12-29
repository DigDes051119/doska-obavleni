"use client";

import { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  Heart,
  Share2,
  Copy,
  Check,
  Trash2,
  MessageCircle,
} from "lucide-react";
import { ListingCard } from "@/components/board/ListingCard";
import { useFavorites } from "@/lib/favorites";
import { SITE_URL } from "@/lib/seo";
import type { ListingWithDetails } from "@/types/database";

const NOTE_PRESETS = [
  "Посмотри, что я выбрала для малыша",
  "Какую коляску берём?",
  "Что из этого купить?",
];

interface FavoritesClientProps {
  embedded?: boolean;
}

export function FavoritesClient({ embedded = false }: FavoritesClientProps = {}) {
  const router = useRouter();
  const { favoriteIds, hydrated, clearFavorites } = useFavorites();

  const [sharedIdsParam, setSharedIdsParam] = useState("");
  const [sharedNote, setSharedNote] = useState("");

  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    setSharedIdsParam(params.get("ids") ?? "");
    setSharedNote(params.get("note") ?? "");
  }, []);

  const isSharedMode = sharedIdsParam.trim().length > 0;

  const targetIds = useMemo(() => {
    if (isSharedMode) {
      return sharedIdsParam
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, 30);
    }
    return favoriteIds;
  }, [isSharedMode, sharedIdsParam, favoriteIds]);

  const [listings, setListings] = useState<ListingWithDetails[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [note, setNote] = useState(NOTE_PRESETS[0]);
  const [copied, setCopied] = useState(false);

  const idsKey = targetIds.join(",");

  useEffect(() => {
    if (!isSharedMode && !hydrated) return;
    if (targetIds.length === 0) {
      setListings([]);
      setIsLoading(false);
      return;
    }

    let cancelled = false;
    setIsLoading(true);
    fetch(`/api/listings?ids=${encodeURIComponent(idsKey)}&limit=30`)
      .then((res) => (res.ok ? res.json() : { listings: [] }))
      .then((json) => {
        if (!cancelled) {
          setListings(Array.isArray(json.listings) ? json.listings : []);
        }
      })
      .catch(() => {
        if (!cancelled) setListings([]);
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idsKey, hydrated, isSharedMode]);

  const shareUrl = useMemo(() => {
    if (favoriteIds.length === 0) return "";
    const base =
      typeof window !== "undefined" ? window.location.origin : SITE_URL;
    const params = new URLSearchParams({
      ids: favoriteIds.slice(0, 30).join(","),
    });
    if (note.trim()) params.set("note", note.trim());
    return `${base}/favorites?${params.toString()}`;
  }, [favoriteIds, note]);

  function handleWhatsAppShare() {
    if (!shareUrl) return;
    const text = `${note.trim() || "Посмотри подборку на Kido Desk"}\n${shareUrl}`;
    window.open(
      `https://wa.me/?text=${encodeURIComponent(text)}`,
      "_blank",
      "noopener,noreferrer"
    );
  }

  async function handleCopyLink() {
    if (!shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore
    }
  }

  return (
    <div className={`min-h-dvh ${embedded ? "pb-[110px] md:pb-[48px]" : "pb-[48px]"}`}>
      <header
        className={`sticky top-0 ${
          embedded ? "md:top-[80px] " : ""
        }z-30 px-[19px] md:px-[36px] pt-[19px] pb-[12px] bg-[#e9f0fb]/85 backdrop-blur-md`}
      >
        <div className="max-w-[1280px] mx-auto flex items-center justify-between gap-[12px]">
          <div className="flex items-center gap-[12px] min-w-0">
            {!embedded && (
              <motion.button
                type="button"
                whileTap={{ scale: 0.92 }}
                onClick={() =>
                  typeof window !== "undefined" && window.history.length > 1
                    ? router.back()
                    : router.push("/")
                }
                aria-label="Назад"
                className="size-[45px] rounded-full bg-white flex items-center justify-center text-[#323232] shadow-[0_2px_10px_rgba(0,30,80,0.06)] shrink-0"
              >
                <ArrowLeft className="size-[20px]" strokeWidth={1.85} />
              </motion.button>
            )}
            <div className="min-w-0">
              <h1 className="text-[21px] font-semibold text-[#323232] truncate leading-tight">
                {isSharedMode ? "Подборка от близких" : "Избранное"}
              </h1>
              <p className="text-[13px] text-[#8a94a6]">
                {listings.length}{" "}
                {listings.length === 1
                  ? "объявление"
                  : listings.length >= 2 && listings.length <= 4
                    ? "объявления"
                    : "объявлений"}
              </p>
            </div>
          </div>

          {!isSharedMode && favoriteIds.length > 0 && (
            <button
              type="button"
              onClick={clearFavorites}
              className="h-[40px] px-[14px] rounded-full bg-white text-[#8a94a6] hover:text-red-500 text-[14px] font-medium flex items-center gap-[6px] shadow-[0_2px_10px_rgba(0,30,80,0.04)] transition-colors shrink-0"
            >
              <Trash2 className="size-[15px]" />
              <span className="hidden sm:inline">Очистить</span>
            </button>
          )}
        </div>
      </header>

      <main className="max-w-[1280px] mx-auto px-[19px] md:px-[36px] space-y-[16px]">
        {/* Shared Note Card */}
        {isSharedMode && (
          <div className="bg-white rounded-[28px] p-[18px] md:p-[22px] shadow-[0_2px_12px_rgba(0,30,80,0.03)] flex flex-col sm:flex-row sm:items-center justify-between gap-[12px]">
            <div className="flex items-start gap-[12px]">
              <div className="size-[42px] rounded-full bg-[#ffe8ed] text-[#e11d48] flex items-center justify-center shrink-0">
                <Heart className="size-[20px] fill-current" />
              </div>
              <div>
                <p className="text-[16px] font-semibold text-[#323232]">
                  {sharedNote || "С вами поделились подборкой на Kido Desk"}
                </p>
                <p className="text-[14px] text-[#8a94a6] mt-[2px]">
                  Нажмите на любую карточку, чтобы посмотреть детали и контакты
                </p>
              </div>
            </div>
            <Link
              href="/"
              className="h-[42px] px-[18px] rounded-full bg-[#deeaff] text-[#007de4] text-[14px] font-medium inline-flex items-center justify-center shrink-0"
            >
              Вся доска →
            </Link>
          </div>
        )}

        {/* Family Share Box (Own Favorites Mode) */}
        {!isSharedMode && listings.length > 0 && (
          <div className="bg-white rounded-[28px] p-[18px] md:p-[22px] shadow-[0_2px_12px_rgba(0,30,80,0.03)] space-y-[12px]">
            <div className="flex items-center gap-[10px]">
              <div className="size-[38px] rounded-full bg-[#deeaff] text-[#007de4] flex items-center justify-center shrink-0">
                <Share2 className="size-[18px]" />
              </div>
              <div>
                <h2 className="text-[17px] font-semibold text-[#323232] leading-tight">
                  Отправить мужу / бабушке
                </h2>
                <p className="text-[13.5px] text-[#8a94a6]">
                  Все выбранные карточки откроются по одной ссылке
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-[6px]">
              {NOTE_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setNote(preset)}
                  className={`px-[12px] py-[6px] rounded-full text-[13px] font-medium transition-colors ${
                    note === preset
                      ? "bg-[#deeaff] text-[#007de4]"
                      : "bg-[#f4f7fc] text-[#5e6a7d]"
                  }`}
                >
                  {preset}
                </button>
              ))}
            </div>

            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Подпись к подборке..."
              maxLength={120}
              className="w-full h-[44px] px-[16px] rounded-[16px] bg-[#f4f7fc] text-[15px] text-[#323232] placeholder:text-[#8a94a6] focus:outline-none focus:ring-2 focus:ring-[#007de4]/30"
            />

            <div className="flex flex-wrap gap-[8px]">
              <button
                type="button"
                onClick={handleWhatsAppShare}
                className="flex-1 min-w-[200px] h-[46px] px-[18px] rounded-full bg-[#16a34a] text-white text-[15px] font-medium flex items-center justify-center gap-[8px] shadow-[0_4px_14px_rgba(22,163,74,0.22)] active:scale-95 transition-transform"
              >
                <MessageCircle className="size-[17px]" />
                Отправить в WhatsApp
              </button>
              <button
                type="button"
                onClick={handleCopyLink}
                className="h-[46px] px-[20px] rounded-full bg-[#deeaff] text-[#007de4] text-[15px] font-medium flex items-center justify-center gap-[6px] active:scale-95 transition-transform"
              >
                {copied ? (
                  <>
                    <Check className="size-[16px]" />
                    Скопировано
                  </>
                ) : (
                  <>
                    <Copy className="size-[16px]" />
                    Скопировать ссылку
                  </>
                )}
              </button>
            </div>
          </div>
        )}

        {/* Grid / Empty State */}
        {isLoading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-[7px] md:gap-[20px]">
            {[1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className="h-[275px] rounded-[28px] bg-white/70 animate-pulse"
              />
            ))}
          </div>
        ) : listings.length === 0 ? (
          <div className="bg-white rounded-[28px] p-[32px] text-center space-y-[14px] shadow-[0_2px_12px_rgba(0,30,80,0.03)] max-w-[440px] mx-auto mt-[20px]">
            <div className="size-[64px] rounded-full bg-[#ffe8ed] text-[#e11d48] flex items-center justify-center mx-auto">
              <Heart className="size-[28px]" />
            </div>
            <div className="space-y-[4px]">
              <p className="text-[19px] font-semibold text-[#323232]">
                {isSharedMode
                  ? "Подборка пуста или объявления сняты"
                  : "В избранном пока пусто"}
              </p>
              <p className="text-[14px] text-[#8a94a6] leading-[1.45]">
                Нажимайте на сердечко на карточках, чтобы сохранить варианты и отправить их семье
              </p>
            </div>
            <Link
              href="/"
              className="inline-flex items-center justify-center h-[46px] px-[24px] rounded-full bg-[#007de4] text-white text-[15px] font-medium"
            >
              Перейти к объявлениям
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-[7px] md:gap-[20px]">
            {listings.map((item, idx) => (
              <ListingCard
                key={item.id}
                listing={item}
                index={idx}
                onSelect={(selected) => router.push(`/listings/${selected.id}`)}
              />
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
