"use client";

import { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft,
  MapPin,
  Phone,
  User as UserIcon,
  ShieldCheck,
  Lock,
} from "lucide-react";
import {
  UiconAngleLeft,
  UiconAngleRight,
  UiconBaby,
  UiconCheck,
  UiconCross,
  UiconExpand,
  UiconHeart,
  UiconPicture,
  UiconShare,
} from "@/components/ui/Uicons";
import { AuthPromptModal } from "@/components/auth/AuthPromptModal";
import { StoryCardModal } from "@/components/board/StoryCardModal";
import { FamilyShareSheet } from "@/components/favorites/FamilyShareSheet";
import { TopHeader } from "@/components/board/TopHeader";
import { BottomNav, type NavTab } from "@/components/navigation/BottomNav";
import { useFavorites } from "@/lib/favorites";
import { toCdnImageUrl } from "@/lib/storage/cdn";
import {
  getAgeGroupLabel,
  getGenderLabel,
  getTrustTagLabel,
} from "@/lib/listing-features";
import { getPlanConfig } from "@/lib/plans";
import type { ListingWithDetails } from "@/types/database";

function maskPhone(phone: string): string {
  let digitsToMask = 4;
  const chars = phone.split("");
  for (let i = chars.length - 1; i >= 0 && digitsToMask > 0; i--) {
    if (/\d/.test(chars[i])) {
      chars[i] = "*";
      digitsToMask--;
    }
  }
  return chars.join("");
}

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
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);
  const [isStoryOpen, setIsStoryOpen] = useState(false);
  const [isFamilyShareOpen, setIsFamilyShareOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const { isFavorite, toggleFavorite, favoriteIds } = useFavorites();
  const fav = isFavorite(listing.id);

  function handleDesktopTabChange(tab: NavTab) {
    if (tab === "board") {
      router.push("/");
    } else if (tab === "favorites") {
      router.push("/?tab=favorites");
    } else if (tab === "my-listings") {
      router.push("/my-listings");
    } else if (tab === "map") {
      router.push("/map");
    } else {
      router.push("/?tab=profile");
    }
  }

  function handleDesktopSearchSubmit() {
    const params = new URLSearchParams({ type: listing.type });
    if (searchQuery.trim()) {
      params.set("q", searchQuery.trim());
    }
    router.push(`/?${params.toString()}`);
  }

  const ageLabel = getAgeGroupLabel(listing.age_group, true);
  const genderLabel = getGenderLabel(listing.gender);
  const trustTags = (listing.trust_tags ?? [])
    .map((id) => ({ id, label: getTrustTagLabel(id) }))
    .filter((t): t is { id: string; label: string } => Boolean(t.label));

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

  useEffect(() => {
    if (!isLightboxOpen) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setIsLightboxOpen(false);
      } else if (e.key === "ArrowRight" && images.length > 1) {
        setActiveImage((prev) => (prev + 1) % images.length);
      } else if (e.key === "ArrowLeft" && images.length > 1) {
        setActiveImage((prev) => (prev - 1 + images.length) % images.length);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isLightboxOpen, images.length]);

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
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
      className="min-h-dvh pb-[36px] md:pt-[156px]"
    >
      {/* Desktop Top Marketplace Navbar + Search Bar */}
      <BottomNav
        activeTab="board"
        desktopOnly
        onTabChange={handleDesktopTabChange}
      />
      <TopHeader
        desktopOnly
        activeType={listing.type}
        onTypeChange={(t) => router.push(`/?type=${t}`)}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onSearchSubmit={handleDesktopSearchSubmit}
        isSearchOpen={false}
        onToggleSearch={() => {}}
        onOpenFilter={() => router.push(`/?type=${listing.type}&filter=1`)}
      />

      {/* Top Bar */}
      <header className="sticky top-0 md:static z-20 px-[19px] md:px-[36px] pt-[19px] md:pt-[10px] pb-[10px] md:pb-[14px] bg-[#e9f0fb]/85 md:bg-transparent backdrop-blur-md md:backdrop-blur-none">
        <div className="max-w-[1040px] mx-auto flex items-center justify-between">
          <motion.button
            type="button"
            whileTap={{ scale: 0.92 }}
            onClick={handleBack}
            aria-label="Назад"
            className="size-[45px] rounded-full bg-white flex items-center justify-center text-[#323232] shadow-[0_2px_10px_rgba(0,30,80,0.06)] hover:bg-[#f4f8ff] transition-colors"
          >
            <ArrowLeft className="size-[20px]" strokeWidth={1.85} />
          </motion.button>

          <div className="flex items-center gap-[8px]">
            <motion.button
              type="button"
              whileTap={{ scale: 0.92 }}
              onClick={() => setIsFamilyShareOpen(true)}
              aria-label="Поделиться"
              title="Поделиться объявлением или избранным"
              className="size-[45px] rounded-full bg-white text-[#323232] flex items-center justify-center shadow-[0_2px_10px_rgba(0,30,80,0.06)] hover:bg-[#f4f8ff] transition-colors"
            >
              <UiconShare className="size-[20px]" />
            </motion.button>

            <motion.button
              type="button"
              whileTap={{ scale: 0.92 }}
              onClick={() => toggleFavorite(listing.id)}
              aria-label={fav ? "Убрать из избранного" : "Добавить в избранное"}
              title={fav ? "В избранном" : "Сохранить в избранное"}
              className={`size-[45px] rounded-full flex items-center justify-center shadow-[0_2px_10px_rgba(0,30,80,0.06)] transition-colors ${
                fav
                  ? "bg-[#ffe8ed] text-[#e11d48]"
                  : "bg-white text-[#323232] hover:bg-[#f4f8ff]"
              }`}
            >
              <UiconHeart className="size-[20px]" filled={fav} />
            </motion.button>
          </div>
        </div>
      </header>

      <main className="max-w-[1040px] mx-auto px-[19px] md:px-[36px] space-y-[12px] lg:space-y-0 lg:grid lg:grid-cols-12 lg:gap-[28px] lg:items-start">
        {/* Image Gallery */}
        <div className="lg:col-span-7 space-y-[10px]">
          <div className="relative w-full h-[300px] md:h-[440px] rounded-[28px] overflow-hidden bg-white p-[4px] shadow-[0_2px_12px_rgba(0,30,80,0.03)]">
            <div className="relative w-full h-full rounded-[24px] overflow-hidden bg-[#f0f4fa]">
              <img
                src={toCdnImageUrl(images[activeImage] ?? images[0])}
                alt={listing.title}
                onClick={() => setIsLightboxOpen(true)}
                className="w-full h-full object-cover cursor-zoom-in"
              />
              <button
                type="button"
                onClick={() => setIsLightboxOpen(true)}
                aria-label="Открыть фото в полном размере"
                className="absolute top-[12px] right-[12px] z-10 size-[38px] rounded-full bg-black/45 backdrop-blur-md text-white flex items-center justify-center hover:bg-black/60 active:scale-95 transition"
              >
                <UiconExpand className="size-[18px]" />
              </button>
              {images.length > 1 && (
                <div className="absolute bottom-[10px] left-1/2 -translate-x-1/2 flex gap-[4px] md:hidden">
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

          {images.length > 1 && (
            <div className="hidden md:flex items-center gap-[8px] overflow-x-auto no-scrollbar pb-[2px]">
              {images.map((src, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setActiveImage(idx)}
                  aria-label={`Фото ${idx + 1}`}
                  className={`size-[72px] rounded-[16px] overflow-hidden bg-white p-[2px] shrink-0 transition-all ${
                    idx === activeImage
                      ? "ring-2 ring-[#007de4] shadow-sm"
                      : "opacity-75 hover:opacity-100"
                  }`}
                >
                  <img
                    src={toCdnImageUrl(src)}
                    alt={`${listing.title} — ${idx + 1}`}
                    className="size-full object-cover rounded-[14px]"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right Sticky Column: Details + Author & Contact */}
        <div className="lg:col-span-5 lg:sticky lg:top-[176px] space-y-[12px]">
        {/* Details Card */}
        <div className="bg-white rounded-[28px] p-[18px] md:p-[24px] space-y-[12px] md:space-y-[16px] shadow-[0_2px_12px_rgba(0,30,80,0.03)]">
          <div className="flex items-start justify-between gap-[10px]">
            <div>
              {listing.type === "ad" && (
                <div className="text-[26px] font-semibold text-[#323232] leading-tight flex items-center gap-[5px]">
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
                    ? "text-[18px] font-medium mt-[4px]"
                    : "text-[22px] font-semibold"
                } text-[#323232]`}
              >
                {listing.title}
              </h1>
            </div>

            {listing.category && (
              <Link
                href={`/category/${listing.category.slug}`}
                className="border border-[#007de4] rounded-[24px] px-[10px] py-[4px] text-[13px] font-medium text-[#007de4] shrink-0"
              >
                {listing.category.name}
              </Link>
            )}
          </div>

          {listing.location && (
            <div className="flex items-center gap-[5px] text-[14px] text-[#8a94a6]">
              <MapPin className="size-[16px]" />
              <span>{listing.location}</span>
            </div>
          )}

          {listing.type === "service" && listing.home_visit && (
            <div className="inline-flex items-center gap-[5px] px-[10px] py-[4px] rounded-full bg-[#e8f8ee] text-[#15803d] text-[13px] font-medium">
              Возможен выезд на дом
            </div>
          )}

          {(ageLabel || genderLabel) && (
            <div className="flex flex-wrap items-center gap-[6px]">
              {ageLabel && (
                <span className="inline-flex items-center gap-[5px] px-[10px] py-[4px] rounded-full bg-[#deeaff] text-[#007de4] text-[13px] font-medium">
                  <UiconBaby className="size-[16px]" />
                  {ageLabel}
                </span>
              )}
              {genderLabel && (
                <span className="inline-flex items-center px-[10px] py-[4px] rounded-full bg-[#f0f4fa] text-[#323232] text-[13px] font-medium">
                  {genderLabel}
                </span>
              )}
            </div>
          )}

          {trustTags.length > 0 && (
            <div className="bg-[#f4fbf6] border border-[#d6f0de] rounded-[18px] p-[12px] space-y-[8px]">
              <p className="text-[12.5px] font-semibold text-[#15803d] uppercase tracking-wider">
                Чек-лист состояния и доверия
              </p>
              <div className="flex flex-wrap gap-[6px]">
                {trustTags.map((tag) => (
                  <span
                    key={tag.id}
                    className="inline-flex items-center gap-[4px] px-[10px] py-[5px] rounded-full bg-white text-[#15803d] text-[13px] font-medium shadow-[0_1px_4px_rgba(21,128,61,0.08)]"
                  >
                    <UiconCheck className="size-[14px]" />
                    {tag.label}
                  </span>
                ))}
              </div>
            </div>
          )}

          {igHref && getPlanConfig(listing.author?.plan).canAddSocialLink && (
            <div>
              <a
                href={igHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-[6px] px-[12px] py-[6px] rounded-full bg-[#f4f7fc] text-[#007de4] text-[14px] font-medium"
              >
                Instagram: {rawIg.startsWith("http") ? "профиль" : `@${rawIg.replace(/^@/, "")}`}
              </a>
            </div>
          )}

          <p className="text-[16px] leading-[1.45] text-[#323232] whitespace-pre-line">
            {listing.description}
          </p>
        </div>

        {/* Author & Contact Card (for ads show author + contact; for services hide author profile and show contact button only) */}
        {listing.type === "service" ? (
          <div className="pt-[2px]">
            {!isAuthenticated ? (
              rawPhone ? (
                isWhatsapp ? (
                  <button
                    type="button"
                    onClick={() => setIsAuthModalOpen(true)}
                    className="w-full h-[48px] rounded-[20px] bg-[#16a34a] text-white text-[17px] font-medium flex items-center justify-center gap-[8px] shadow-[0_4px_16px_rgba(22,163,74,0.24)] active:scale-95 transition-transform"
                  >
                    <Phone className="size-[16px]" />
                    Написать WhatsApp
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setIsAuthModalOpen(true)}
                    className="w-full h-[48px] rounded-[20px] bg-[#007de4] text-white text-[17px] font-medium flex items-center justify-center gap-[8px] shadow-[0_4px_16px_rgba(0,125,228,0.24)] active:scale-95 transition-transform"
                  >
                    <Phone className="size-[16px]" />
                    <span>{maskPhone(rawPhone)}</span>
                  </button>
                )
              ) : (
                <button
                  type="button"
                  onClick={() => setIsAuthModalOpen(true)}
                  className="w-full h-[48px] rounded-[20px] bg-[#007de4] text-white text-[16px] font-medium flex items-center justify-center gap-[8px] shadow-[0_4px_16px_rgba(0,125,228,0.24)] active:scale-95 transition-transform"
                >
                  <Lock className="size-[15px]" />
                  Войти, чтобы связаться
                </button>
              )
            ) : (
              rawPhone &&
              (isWhatsapp ? (
                <a
                  href={`https://wa.me/${digits}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={trackContactClick}
                  className="w-full h-[48px] rounded-[20px] bg-[#16a34a] text-white text-[17px] font-medium flex items-center justify-center gap-[8px] shadow-[0_4px_16px_rgba(22,163,74,0.24)] active:scale-95 transition-transform"
                >
                  <Phone className="size-[16px]" />
                  Написать WhatsApp
                </a>
              ) : (
                <a
                  href={`tel:${rawPhone}`}
                  onClick={trackContactClick}
                  className="w-full h-[48px] rounded-[20px] bg-[#007de4] text-white text-[17px] font-medium flex items-center justify-center gap-[8px] shadow-[0_4px_16px_rgba(0,125,228,0.24)] active:scale-95 transition-transform"
                >
                  <Phone className="size-[16px]" />
                  Позвонить
                </a>
              ))
            )}
          </div>
        ) : (
          <div className="bg-white rounded-[24px] p-[14px] md:p-[18px] flex items-center justify-between gap-[10px] md:gap-[14px] shadow-[0_2px_12px_rgba(0,30,80,0.03)]">
            <button
              type="button"
              onClick={() => {
                if (!isAuthenticated) {
                  setIsAuthModalOpen(true);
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
                    src={toCdnImageUrl(listing.author.avatar_url)}
                    alt={listing.author.full_name ?? "Автор"}
                    className="size-full object-cover"
                  />
                ) : (
                  <UserIcon className="size-[19px]" />
                )}
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-[5px]">
                  <p className="text-[16px] font-medium text-[#323232] truncate">
                    {listing.author?.full_name || "Пользователь"}
                  </p>
                  {getPlanConfig(listing.author?.plan).isVerified && (
                    <span className="inline-flex items-center gap-[3px] px-[6px] py-[1px] md:px-[8px] md:py-[3px] rounded-full bg-[#deeaff] text-[#007de4] text-[12px] font-medium shrink-0">
                      <ShieldCheck className="size-[14px]" />
                      Проверен
                    </span>
                  )}
                </div>
                <p className="text-[13px] text-[#007de4]">
                  {isAuthenticated
                    ? "Смотреть профиль →"
                    : "Войти для просмотра профиля →"}
                </p>
              </div>
            </button>

            {!isAuthenticated ? (
              rawPhone ? (
                isWhatsapp ? (
                  <button
                    type="button"
                    onClick={() => setIsAuthModalOpen(true)}
                    className="h-[40px] md:h-[44px] px-[16px] md:px-[18px] rounded-full bg-[#16a34a] text-white text-[15px] font-medium flex items-center gap-[6px] shrink-0 active:scale-95 transition-transform"
                  >
                    <Phone className="size-[14px]" />
                    WhatsApp
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setIsAuthModalOpen(true)}
                    className="h-[40px] md:h-[44px] px-[14px] md:px-[18px] rounded-full bg-[#007de4] text-white text-[14px] font-medium flex items-center gap-[6px] shrink-0 active:scale-95 transition-transform whitespace-nowrap"
                  >
                    <Phone className="size-[14px]" />
                    <span>{maskPhone(rawPhone)}</span>
                  </button>
                )
              ) : (
                <button
                  type="button"
                  onClick={() => setIsAuthModalOpen(true)}
                  className="h-[40px] md:h-[44px] px-[14px] md:px-[18px] rounded-full bg-[#007de4] text-white text-[14px] font-medium flex items-center gap-[6px] shrink-0 active:scale-95 transition-transform"
                >
                  <Lock className="size-[13px]" />
                  Войти, чтобы связаться
                </button>
              )
            ) : (
              rawPhone &&
              (isWhatsapp ? (
                <a
                  href={`https://wa.me/${digits}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={trackContactClick}
                  className="h-[40px] md:h-[44px] px-[16px] md:px-[18px] rounded-full bg-[#16a34a] text-white text-[15px] font-medium flex items-center gap-[6px] shrink-0"
                >
                  <Phone className="size-[14px]" />
                  WhatsApp
                </a>
              ) : (
                <a
                  href={`tel:${rawPhone}`}
                  onClick={trackContactClick}
                  className="h-[40px] md:h-[44px] px-[16px] md:px-[18px] rounded-full bg-[#007de4] text-white text-[15px] font-medium flex items-center gap-[6px] shrink-0"
                >
                  <Phone className="size-[14px]" />
                  Позвонить
                </a>
              ))
            )}
          </div>
        )}
        {/* Instagram Stories 9:16 Action Card */}
        <motion.button
          type="button"
          whileTap={{ scale: 0.98 }}
          onClick={() => setIsStoryOpen(true)}
          className="w-full bg-white rounded-[24px] p-[14px] md:p-[18px] flex items-center justify-between gap-[12px] shadow-[0_2px_12px_rgba(0,30,80,0.03)] hover:bg-[#f7faff] transition-colors text-left"
        >
          <div className="flex items-center gap-[12px] min-w-0">
            <div className="size-[38px] rounded-full bg-[#deeaff] text-[#007de4] flex items-center justify-center shrink-0">
              <UiconPicture className="size-[18px]" />
            </div>
            <div className="min-w-0">
              <p className="text-[16px] font-semibold text-[#323232] truncate">
                Карточка для Instagram Stories
              </p>
              <p className="text-[14px] text-[#8a94a6] truncate">
                Готовая картинка 9:16 для публикации
              </p>
            </div>
          </div>
          <UiconAngleRight className="size-[18px] text-[#8a94a6] shrink-0" />
        </motion.button>
        </div>
      </main>

      <StoryCardModal
        listing={isStoryOpen ? listing : null}
        onClose={() => setIsStoryOpen(false)}
      />

      <FamilyShareSheet
        isOpen={isFamilyShareOpen}
        onClose={() => setIsFamilyShareOpen(false)}
        listingIds={favoriteIds}
        singleListing={{ id: listing.id, title: listing.title }}
      />

      <AuthPromptModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        nextPath={`/listings/${listing.id}`}
        description="Войдите в аккаунт, чтобы увидеть номер телефона и связаться с продавцом"
      />

      {typeof document !== "undefined" &&
        createPortal(
          <AnimatePresence>
            {isLightboxOpen && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
                onClick={() => setIsLightboxOpen(false)}
                className="fixed inset-0 z-[120] bg-black/95 flex items-center justify-center p-[16px]"
              >
                {images.length > 1 && (
                  <div className="absolute top-[18px] left-[20px] px-[12px] py-[6px] rounded-full bg-white/15 backdrop-blur-md text-white text-[14px] font-medium">
                    {activeImage + 1} / {images.length}
                  </div>
                )}

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setIsLightboxOpen(false);
                  }}
                  aria-label="Закрыть просмотр"
                  className="absolute top-[16px] right-[16px] z-10 size-[42px] rounded-full bg-white/15 backdrop-blur-md text-white flex items-center justify-center hover:bg-white/25 active:scale-95 transition"
                >
                  <UiconCross className="size-[22px]" />
                </button>

                {images.length > 1 && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setActiveImage(
                        (prev) => (prev - 1 + images.length) % images.length
                      );
                    }}
                    aria-label="Предыдущее фото"
                    className="absolute left-[14px] top-1/2 -translate-y-1/2 z-10 size-[44px] rounded-full bg-white/15 backdrop-blur-md text-white flex items-center justify-center hover:bg-white/25 active:scale-95 transition"
                  >
                    <UiconAngleLeft className="size-[24px]" />
                  </button>
                )}

                <motion.img
                  key={activeImage}
                  initial={{ opacity: 0.6, scale: 0.96 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.96 }}
                  transition={{ duration: 0.2 }}
                  src={toCdnImageUrl(images[activeImage] ?? images[0])}
                  alt={listing.title}
                  onClick={(e) => e.stopPropagation()}
                  className="max-w-[94vw] max-h-[86dvh] object-contain rounded-[12px] select-none"
                />

                {images.length > 1 && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setActiveImage((prev) => (prev + 1) % images.length);
                    }}
                    aria-label="Следующее фото"
                    className="absolute right-[14px] top-1/2 -translate-y-1/2 z-10 size-[44px] rounded-full bg-white/15 backdrop-blur-md text-white flex items-center justify-center hover:bg-white/25 active:scale-95 transition"
                  >
                    <UiconAngleRight className="size-[24px]" />
                  </button>
                )}
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </motion.div>
  );
}
