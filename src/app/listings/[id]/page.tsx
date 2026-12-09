"use client";

import { useState, useEffect, use } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { ArrowLeft, MapPin, Phone, User as UserIcon, Loader2, ShieldCheck, Lock } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { getPlanConfig } from "@/lib/plans";
import type { ListingWithDetails } from "@/types/database";

export default function ListingDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();
  const [listing, setListing] = useState<ListingWithDetails | null>(null);
  const [requiresAuth, setRequiresAuth] = useState(false);
  const [limitError, setLimitError] = useState<string | null>(null);
  const [activeImage, setActiveImage] = useState(0);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const res = await fetch(`/api/listings/${id}`);
        if (res.status === 401) {
          if (!cancelled) setRequiresAuth(true);
          return;
        }
        if (res.status === 403) {
          const json = await res.json().catch(() => ({}));
          if (!cancelled) {
            setLimitError(
              json.error ||
                "Достигнут недельный лимит просмотров на тарифе Free."
            );
          }
          return;
        }
        if (res.ok) {
          const json = await res.json();
          if (!cancelled && json.listing) {
            setListing(json.listing);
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
          <p className="text-[17px] font-semibold text-[#323232]">
            Нужна авторизация
          </p>
          <p className="text-[13px] text-[#8a94a6] leading-[1.45]">
            Войдите через Google, чтобы просматривать детали объявления и контакты
          </p>
          <button
            type="button"
            onClick={() =>
              createClient().auth.signInWithOAuth({
                provider: "google",
                options: {
                  redirectTo: `${window.location.origin}/api/auth/callback?next=/listings/${id}`,
                },
              })
            }
            className="w-full h-[46px] rounded-full bg-[#007de4] text-white text-[14px] font-medium"
          >
            Войти с помощью Google
          </button>
          <button
            type="button"
            onClick={() => router.back()}
            className="w-full h-[40px] rounded-full bg-[#f0f4fa] text-[#323232] text-[13px] font-medium"
          >
            Назад
          </button>
        </div>
      </div>
    );
  }

  if (limitError) {
    return (
      <div className="min-h-dvh px-[19px] flex flex-col items-center justify-center text-center gap-[14px]">
        <div className="bg-white rounded-[28px] p-[24px] space-y-[12px] shadow-[0_2px_12px_rgba(0,30,80,0.04)] max-w-[340px]">
          <div className="size-[56px] rounded-full bg-[#deeaff] text-[#007de4] flex items-center justify-center mx-auto">
            <Lock className="size-[24px]" />
          </div>
          <p className="text-[16px] font-semibold text-[#323232]">
            Лимит просмотров исчерпан
          </p>
          <p className="text-[13px] text-[#8a94a6] leading-[1.45]">
            {limitError}
          </p>
          <button
            type="button"
            onClick={() => router.back()}
            className="w-full h-[44px] rounded-full bg-[#007de4] text-white text-[14px] font-medium"
          >
            Назад
          </button>
        </div>
      </div>
    );
  }

  if (!listing) {
    return (
      <div className="min-h-dvh px-[19px] pt-[19px] flex flex-col items-center justify-center text-center gap-[12px]">
        <p className="text-[16px] font-medium text-[#323232]">
          Объявление не найдено
        </p>
        <button
          type="button"
          onClick={() => router.back()}
          className="px-[18px] py-[10px] rounded-full bg-[#007de4] text-white text-[13px] font-medium"
        >
          Вернуться назад
        </button>
      </div>
    );
  }

  const images =
    listing.images && listing.images.length > 0
      ? listing.images
      : ["https://images.unsplash.com/photo-1519689680058-324335c77eba?w=600&q=80"];

  const formattedPrice =
    listing.price !== null && listing.price !== undefined
      ? new Intl.NumberFormat("ru-RU").format(listing.price)
      : "Договорная";

  return (
    <motion.div
      initial={{ opacity: 0, filter: "blur(6px)" }}
      animate={{ opacity: 1, filter: "blur(0px)" }}
      transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
      className="min-h-dvh pb-[36px]"
    >
      {/* Top Bar */}
      <header className="sticky top-0 z-30 px-[19px] pt-[19px] pb-[10px] flex items-center justify-between">
        <motion.button
          type="button"
          whileTap={{ scale: 0.92 }}
          onClick={() => router.back()}
          aria-label="Назад"
          className="size-[45px] rounded-full bg-white flex items-center justify-center text-[#323232] shadow-[0_2px_10px_rgba(0,30,80,0.06)]"
        >
          <ArrowLeft className="size-[20px]" strokeWidth={1.85} />
        </motion.button>
      </header>

      <main className="px-[19px] space-y-[12px]">
        {/* Image Gallery */}
        <div className="relative w-full h-[300px] rounded-[28px] overflow-hidden bg-white p-[4px] shadow-[0_2px_12px_rgba(0,30,80,0.03)]">
          <div className="relative w-full h-full rounded-[24px] overflow-hidden bg-[#f0f4fa]">
            <img
              src={images[activeImage] ?? images[0]}
              alt={listing.title}
              className="w-full h-full object-cover"
            />
            {images.length > 1 && (
              <div className="absolute bottom-[10px] left-1/2 -translate-x-1/2 flex gap-[4px]">
                {images.map((_, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setActiveImage(idx)}
                    className={`h-[6px] rounded-full transition-all ${
                      idx === activeImage
                        ? "w-[28px] bg-white"
                        : "w-[8px] bg-white/60"
                    }`}
                  />
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Details Card */}
        <div className="bg-white rounded-[28px] p-[18px] space-y-[12px] shadow-[0_2px_12px_rgba(0,30,80,0.03)]">
          <div className="flex items-start justify-between gap-[10px]">
            <div>
              {listing.type === "ad" && (
                <div className="text-[24px] font-semibold text-[#323232] leading-tight">
                  {formattedPrice}
                </div>
              )}
              <h1
                className={`${
                  listing.type === "ad"
                    ? "text-[16px] font-medium mt-[2px]"
                    : "text-[20px] font-semibold"
                } text-[#323232]`}
              >
                {listing.title}
              </h1>
            </div>

            {listing.category && (
              <span className="border border-[#007de4] rounded-[24px] px-[10px] py-[4px] text-[11px] font-medium text-[#007de4] shrink-0">
                {listing.category.name}
              </span>
            )}
          </div>

          {listing.location && (
            <div className="flex items-center gap-[5px] text-[12px] text-[#8a94a6]">
              <MapPin className="size-[14px]" />
              <span>{listing.location}</span>
            </div>
          )}

          <p className="text-[14px] leading-[1.45] text-[#323232] whitespace-pre-line">
            {listing.description}
          </p>
        </div>

        {/* Author Card (clickable -> opens /users/[id]) */}
        <div className="bg-white rounded-[24px] p-[14px] flex items-center justify-between shadow-[0_2px_12px_rgba(0,30,80,0.03)]">
          <button
            type="button"
            onClick={() => {
              if (listing.author?.id) {
                router.push(`/users/${listing.author.id}`);
              }
            }}
            className="flex items-center gap-[10px] text-left min-w-0"
          >
            <div className="size-[42px] rounded-full bg-[#deeaff] flex items-center justify-center text-[#007de4] overflow-hidden shrink-0">
              {listing.author?.avatar_url ? (
                <img
                  src={listing.author.avatar_url}
                  alt={listing.author.full_name ?? "Автор"}
                  className="size-full object-cover"
                />
              ) : (
                <UserIcon className="size-[19px]" />
              )}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-[5px]">
                <p className="text-[14px] font-medium text-[#323232] truncate">
                  {listing.author?.full_name || "Пользователь"}
                </p>
                {getPlanConfig(listing.author?.plan).isVerified && (
                  <span className="inline-flex items-center gap-[3px] px-[6px] py-[1px] rounded-full bg-[#deeaff] text-[#007de4] text-[10px] font-medium shrink-0">
                    <ShieldCheck className="size-[10px]" />
                    Проверен
                  </span>
                )}
              </div>
              <p className="text-[11px] text-[#007de4]">
                Смотреть профиль →
              </p>
            </div>
          </button>

          {(listing.contact_phone || listing.author?.phone) && (() => {
            const rawPhone = listing.contact_phone || listing.author?.phone || "";
            const digits = rawPhone.replace(/\D/g, "");
            const isWhatsapp = listing.contact_type === "whatsapp";
            return isWhatsapp ? (
              <a
                href={`https://wa.me/${digits}`}
                target="_blank"
                rel="noopener noreferrer"
                className="h-[40px] px-[16px] rounded-full bg-[#16a34a] text-white text-[13px] font-medium flex items-center gap-[6px]"
              >
                <Phone className="size-[14px]" />
                WhatsApp
              </a>
            ) : (
              <a
                href={`tel:${rawPhone}`}
                className="h-[40px] px-[16px] rounded-full bg-[#007de4] text-white text-[13px] font-medium flex items-center gap-[6px]"
              >
                <Phone className="size-[14px]" />
                Позвонить
              </a>
            );
          })()}
        </div>
      </main>
    </motion.div>
  );
}
