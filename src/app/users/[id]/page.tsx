"use client";

import { useState, useEffect, use } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { ArrowLeft, MapPin, Phone, ShieldCheck, Loader2, Lock } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { ListingCard } from "@/components/board/ListingCard";
import { UiconUser } from "@/components/ui/Uicons";
import { getPlanConfig } from "@/lib/plans";
import { toCdnImageUrl } from "@/lib/storage/cdn";
import type { ListingWithDetails, Profile } from "@/types/database";

export default function PublicUserProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [listings, setListings] = useState<ListingWithDetails[]>([]);
  const [requiresAuth, setRequiresAuth] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [visibleCount, setVisibleCount] = useState(24);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const res = await fetch(`/api/users/${id}`);
        if (res.status === 401) {
          if (!cancelled) setRequiresAuth(true);
          return;
        }
        if (res.ok) {
          const json = await res.json();
          if (!cancelled) {
            setProfile(json.profile ?? null);
            setListings(json.listings ?? []);
          }
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [id]);

  if (isLoading) {
    return (
      <div className="min-h-dvh flex items-center justify-center">
        <Loader2 className="size-[26px] animate-spin text-[#007de4]" />
      </div>
    );
  }

  if (requiresAuth) {
    return (
      <div className="min-h-dvh px-[19px] flex flex-col items-center justify-center text-center gap-[14px]">
        <div className="bg-white rounded-[28px] p-[24px] space-y-[14px] shadow-[0_2px_12px_rgba(0,30,80,0.04)] max-w-[340px] w-full">
          <div className="size-[56px] rounded-full bg-[#deeaff] text-[#007de4] flex items-center justify-center mx-auto">
            <Lock className="size-[24px]" />
          </div>
          <p className="text-[19px] font-semibold text-[#323232]">
            Нужна авторизация
          </p>
          <p className="text-[15px] text-[#8a94a6] leading-[1.45]">
            Войдите через Google, чтобы просматривать профиль пользователя
          </p>
          <button
            type="button"
            onClick={() =>
              createClient().auth.signInWithOAuth({
                provider: "google",
                options: {
                  redirectTo: `${window.location.origin}/api/auth/callback?next=/users/${id}`,
                },
              })
            }
            className="w-full h-[46px] rounded-full bg-[#007de4] text-white text-[16px] font-medium"
          >
            Войти с помощью Google
          </button>
          <button
            type="button"
            onClick={() => router.back()}
            className="w-full h-[40px] rounded-full bg-[#f0f4fa] text-[#323232] text-[15px] font-medium"
          >
            Назад
          </button>
        </div>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="min-h-dvh px-[19px] flex flex-col items-center justify-center text-center gap-[12px]">
        <p className="text-[18px] font-medium text-[#323232]">
          Пользователь не найден
        </p>
        <button
          type="button"
          onClick={() => router.back()}
          className="px-[18px] py-[10px] rounded-full bg-[#007de4] text-white text-[15px] font-medium"
        >
          Вернуться назад
        </button>
      </div>
    );
  }

  const isVerified = getPlanConfig(profile.plan).isVerified;
  const rawIg = profile.instagram_url?.trim() || "";
  const igHref = rawIg
    ? rawIg.startsWith("http")
      ? rawIg
      : `https://instagram.com/${rawIg.replace(/^@/, "")}`
    : "";
  const visibleListings = listings.slice(0, visibleCount);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
      className="min-h-dvh pb-[40px]"
    >
      {/* Top Bar */}
      <header className="sticky top-0 z-30 px-[19px] md:px-[28px] pt-[19px] pb-[10px] bg-[#e9f0fb]/85 backdrop-blur-md">
        <div className="max-w-[980px] mx-auto flex items-center">
          <motion.button
            type="button"
            whileTap={{ scale: 0.92 }}
            onClick={() => router.back()}
            aria-label="Назад"
            className="size-[45px] rounded-full bg-white flex items-center justify-center text-[#323232] shadow-[0_2px_10px_rgba(0,30,80,0.06)]"
          >
            <ArrowLeft className="size-[20px]" strokeWidth={1.85} />
          </motion.button>
        </div>
      </header>

      <main className="max-w-[980px] mx-auto px-[19px] md:px-[28px] space-y-[18px]">
        {/* User Hero */}
        <div className="bg-white rounded-[28px] p-[22px] flex flex-col items-center text-center shadow-[0_2px_12px_rgba(0,30,80,0.03)]">
          <div className="size-[88px] rounded-full bg-[#deeaff] text-[#007de4] flex items-center justify-center overflow-hidden shadow-sm">
            {profile.avatar_url ? (
              <img
                src={toCdnImageUrl(profile.avatar_url)}
                alt={profile.full_name ?? "Пользователь"}
                className="size-full object-cover"
              />
            ) : (
              <UiconUser className="size-[34px]" />
            )}
          </div>

          <div className="mt-[12px] flex items-center gap-[6px]">
            <h1 className="text-[20px] font-semibold text-[#323232]">
              {profile.full_name || "Пользователь"}
            </h1>
            {isVerified && (
              <span className="inline-flex items-center gap-[4px] px-[8px] py-[2px] rounded-full bg-[#deeaff] text-[#007de4] text-[13px] font-medium">
                <ShieldCheck className="size-[14px]" />
                Проверен
              </span>
            )}
          </div>

          {profile.city && (
            <div className="mt-[4px] flex items-center gap-[4px] text-[14px] text-[#8a94a6]">
              <MapPin className="size-[13px]" />
              <span>{profile.city}</span>
            </div>
          )}

          {profile.phone && (
            <a
              href={`tel:${profile.phone}`}
              className="mt-[14px] h-[42px] px-[20px] rounded-full bg-[#007de4] text-white text-[15px] font-medium flex items-center gap-[6px] shadow-[0_4px_12px_rgba(0,125,228,0.24)]"
            >
              <Phone className="size-[14px]" />
              Позвонить
            </a>
          )}

          {igHref && getPlanConfig(profile.plan).canAddSocialLink && (
            <a
              href={igHref}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-[10px] inline-flex items-center gap-[6px] px-[14px] py-[7px] rounded-full bg-[#f4f7fc] text-[#007de4] text-[14px] font-medium hover:bg-[#eaf2ff] transition-colors"
            >
              Instagram:{" "}
              {rawIg.startsWith("http")
                ? rawIg.replace(/^https?:\/\/(?:www\.)?instagram\.com\//i, "@").replace(/\/+$/, "")
                : `@${rawIg.replace(/^@/, "")}`}
            </a>
          )}
        </div>

        {/* User's Listings */}
        <div className="space-y-[10px]">
          <h2 className="text-[18px] font-semibold text-[#323232] px-[4px]">
            Объявления пользователя ({listings.length})
          </h2>

          {listings.length === 0 ? (
            <div className="bg-white rounded-[24px] p-[24px] text-center text-[15px] text-[#8a94a6]">
              Активных объявлений пока нет
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-[7px] md:gap-[14px]">
                {visibleListings.map((item, idx) => (
                  <ListingCard
                    key={item.id}
                    listing={item}
                    index={idx}
                    onSelect={(l) => router.push(`/listings/${l.id}`)}
                  />
                ))}
              </div>
              {listings.length > visibleCount && (
                <div className="flex justify-center pt-[8px]">
                  <button
                    type="button"
                    onClick={() => setVisibleCount((prev) => prev + 24)}
                    className="h-[44px] px-[26px] rounded-full bg-white text-[#007de4] text-[15px] font-semibold shadow-[0_2px_10px_rgba(0,30,80,0.06)] hover:bg-[#f4f8ff] active:scale-[0.98] transition-all"
                  >
                    Показать ещё ({listings.length - visibleCount})
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </main>
    </motion.div>
  );
}
