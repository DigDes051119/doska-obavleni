"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  MapPin,
  Phone,
  User as UserIcon,
  ShieldCheck,
  Lock,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { getPlanConfig } from "@/lib/plans";
import type { ListingWithDetails } from "@/types/database";

interface ListingDetailClientProps {
  listing: ListingWithDetails;
  isAuthenticated: boolean;
}

export function ListingDetailClient({
  listing,
  isAuthenticated,
}: ListingDetailClientProps) {
  const router = useRouter();
  const [activeImage, setActiveImage] = useState(0);

  const images =
    listing.images && listing.images.length > 0
      ? listing.images
      : ["/figma/2a172.png"];

  const formattedPrice =
    listing.price !== null && listing.price !== undefined
      ? new Intl.NumberFormat("ru-RU").format(listing.price)
      : "Договорная";

  function handleBack() {
    if (typeof window !== "undefined" && window.history.length > 1) {
      router.back();
    } else {
      router.push("/");
    }
  }

  async function handleGoogleLogin() {
    const supabase = createClient();
    await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/api/auth/callback?next=/listings/${listing.id}`,
      },
    });
  }

  const rawPhone = listing.contact_phone || listing.author?.phone || "";
  const digits = rawPhone.replace(/\D/g, "");
  const isWhatsapp = listing.contact_type === "whatsapp";

  const rawIg = listing.author?.instagram_url?.trim() || "";
  const igHref = rawIg
    ? rawIg.startsWith("http")
      ? rawIg
      : `https://instagram.com/${rawIg.replace(/^@/, "")}`
    : "";

  useEffect(() => {
    fetch(`/api/listings/${listing.id}/metric`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ metric: "view" }),
    }).catch(() => {});
  }, [listing.id]);

  function trackContactClick() {
    fetch(`/api/listings/${listing.id}/metric`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ metric: "contact_click" }),
    }).catch(() => {});
  }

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
          onClick={handleBack}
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
                    aria-label={`Фото ${idx + 1}`}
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
                <div className="text-[24px] font-semibold text-[#323232] leading-tight flex items-center gap-[5px]">
                  <span>{formattedPrice}</span>
                  {listing.price !== null &&
                    (listing.currency === "USD" ? (
                      <span>$</span>
                    ) : (
                      <img
                        src="/figma/90fcb.svg"
                        alt="сом"
                        className="h-[17px] w-[12px] object-contain"
                      />
                    ))}
                </div>
              )}
              <h1
                className={`${
                  listing.type === "ad"
                    ? "text-[16px] font-medium mt-[4px]"
                    : "text-[20px] font-semibold"
                } text-[#323232]`}
              >
                {listing.title}
              </h1>
            </div>

            {listing.category && (
              <Link
                href={`/category/${listing.category.slug}`}
                className="border border-[#007de4] rounded-[24px] px-[10px] py-[4px] text-[11px] font-medium text-[#007de4] shrink-0"
              >
                {listing.category.name}
              </Link>
            )}
          </div>

          {listing.location && (
            <div className="flex items-center gap-[5px] text-[12px] text-[#8a94a6]">
              <MapPin className="size-[14px]" />
              <span>{listing.location}</span>
            </div>
          )}

          {listing.type === "service" && listing.home_visit && (
            <div className="inline-flex items-center gap-[5px] px-[10px] py-[4px] rounded-full bg-[#e8f8ee] text-[#15803d] text-[11px] font-medium">
              Возможен выезд на дом
            </div>
          )}

          {igHref && getPlanConfig(listing.author?.plan).canAddSocialLink && (
            <div>
              <a
                href={igHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-[6px] px-[12px] py-[6px] rounded-full bg-[#f4f7fc] text-[#007de4] text-[12px] font-medium"
              >
                Instagram: {rawIg.startsWith("http") ? "профиль" : `@${rawIg.replace(/^@/, "")}`}
              </a>
            </div>
          )}

          <p className="text-[14px] leading-[1.45] text-[#323232] whitespace-pre-line">
            {listing.description}
          </p>
        </div>

        {/* Author & Contact Card (for ads show author + contact; for services hide author profile and show contact button only) */}
        {listing.type === "service" ? (
          <div className="pt-[2px]">
            {!isAuthenticated ? (
              <button
                type="button"
                onClick={handleGoogleLogin}
                className="w-full h-[48px] rounded-[20px] bg-[#007de4] text-white text-[14px] font-medium flex items-center justify-center gap-[8px] shadow-[0_4px_16px_rgba(0,125,228,0.24)] active:scale-95 transition-transform"
              >
                <Lock className="size-[15px]" />
                Войти, чтобы связаться
              </button>
            ) : (
              rawPhone &&
              (isWhatsapp ? (
                <a
                  href={`https://wa.me/${digits}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={trackContactClick}
                  className="w-full h-[48px] rounded-[20px] bg-[#16a34a] text-white text-[15px] font-medium flex items-center justify-center gap-[8px] shadow-[0_4px_16px_rgba(22,163,74,0.24)] active:scale-95 transition-transform"
                >
                  <Phone className="size-[16px]" />
                  Написать WhatsApp
                </a>
              ) : (
                <a
                  href={`tel:${rawPhone}`}
                  onClick={trackContactClick}
                  className="w-full h-[48px] rounded-[20px] bg-[#007de4] text-white text-[15px] font-medium flex items-center justify-center gap-[8px] shadow-[0_4px_16px_rgba(0,125,228,0.24)] active:scale-95 transition-transform"
                >
                  <Phone className="size-[16px]" />
                  Позвонить
                </a>
              ))
            )}
          </div>
        ) : (
          <div className="bg-white rounded-[24px] p-[14px] flex items-center justify-between gap-[10px] shadow-[0_2px_12px_rgba(0,30,80,0.03)]">
            <button
              type="button"
              onClick={() => {
                if (!isAuthenticated) {
                  handleGoogleLogin();
                  return;
                }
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
                  {isAuthenticated
                    ? "Смотреть профиль →"
                    : "Войти для просмотра профиля →"}
                </p>
              </div>
            </button>

            {!isAuthenticated ? (
              <button
                type="button"
                onClick={handleGoogleLogin}
                className="h-[40px] px-[14px] rounded-full bg-[#007de4] text-white text-[12px] font-medium flex items-center gap-[6px] shrink-0 active:scale-95 transition-transform"
              >
                <Lock className="size-[13px]" />
                Войти, чтобы связаться
              </button>
            ) : (
              rawPhone &&
              (isWhatsapp ? (
                <a
                  href={`https://wa.me/${digits}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="h-[40px] px-[16px] rounded-full bg-[#16a34a] text-white text-[13px] font-medium flex items-center gap-[6px] shrink-0"
                >
                  <Phone className="size-[14px]" />
                  WhatsApp
                </a>
              ) : (
                <a
                  href={`tel:${rawPhone}`}
                  className="h-[40px] px-[16px] rounded-full bg-[#007de4] text-white text-[13px] font-medium flex items-center gap-[6px] shrink-0"
                >
                  <Phone className="size-[14px]" />
                  Позвонить
                </a>
              ))
            )}
          </div>
        )}
      </main>
    </motion.div>
  );
}
