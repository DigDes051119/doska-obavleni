"use client";

import { useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { UiconHeart } from "@/components/ui/Uicons";
import { toCdnImageUrl } from "@/lib/storage/cdn";
import { useFavorites } from "@/lib/favorites";
import {
  HIGH_SIGNAL_TRUST_TAGS,
  getAgeGroupLabel,
  getTrustTagLabel,
} from "@/lib/listing-features";
import type { ListingWithDetails } from "@/types/database";

interface ListingCardProps {
  listing: ListingWithDetails;
  index: number;
  onSelect?: (listing: ListingWithDetails) => void;
}

function formatPrice(price: number | null) {
  if (price === null || price === undefined) return "Договорная";
  return new Intl.NumberFormat("ru-RU").format(price);
}

export function ListingCard({ listing, index, onSelect }: ListingCardProps) {
  const router = useRouter();
  const [activeImage, setActiveImage] = useState(0);
  const [swipeDir, setSwipeDir] = useState(1);
  const pointerStartX = useRef<number | null>(null);
  const didSwipe = useRef(false);
  const prefetchedRef = useRef(false);
  const { isFavorite, toggleFavorite } = useFavorites();
  const fav = isFavorite(listing.id);

  function handlePrefetch() {
    if (prefetchedRef.current) return;
    prefetchedRef.current = true;
    router.prefetch(`/listings/${listing.id}`);
  }

  const highSignalTag = (listing.trust_tags ?? []).find((t) =>
    HIGH_SIGNAL_TRUST_TAGS.includes(t as (typeof HIGH_SIGNAL_TRUST_TAGS)[number])
  );
  const microLabel = highSignalTag
    ? getTrustTagLabel(highSignalTag, true)
    : listing.age_group && listing.age_group !== "all"
      ? getAgeGroupLabel(listing.age_group, true)
      : null;

  const images =
    listing.images && listing.images.length > 0
      ? listing.images
      : ["/figma/2a172.png"];

  const indicatorCount = images.length;

  function handlePointerDown(e: React.PointerEvent) {
    pointerStartX.current = e.clientX;
    didSwipe.current = false;
  }

  function handlePointerUp(e: React.PointerEvent) {
    if (pointerStartX.current === null) return;
    const diff = e.clientX - pointerStartX.current;
    if (Math.abs(diff) > 28 && images.length > 1) {
      didSwipe.current = true;
      if (diff < 0) {
        setSwipeDir(1);
        setActiveImage((prev) => (prev + 1) % images.length);
      } else {
        setSwipeDir(-1);
        setActiveImage((prev) => (prev - 1 + images.length) % images.length);
      }
    }
    pointerStartX.current = null;
  }

  function handleCardClick() {
    if (didSwipe.current) {
      didSwipe.current = false;
      return;
    }
    onSelect?.(listing);
  }

  return (
    <motion.article
      whileTap={{ scale: 0.975, transition: { duration: 0.12 } }}
      onPointerEnter={handlePrefetch}
      onTouchStart={handlePrefetch}
      onClick={handleCardClick}
      className="bg-white rounded-[28px] w-full min-w-0 overflow-hidden min-h-[275px] p-[4px] md:p-[6px] flex flex-col cursor-pointer shadow-[0_2px_12px_rgba(0,30,80,0.03)] md:hover:-translate-y-[2px] md:hover:shadow-[0_10px_28px_rgba(0,30,80,0.08)] transition-all select-none"
    >
      {/* Image Container with Directional Swipe */}
      <div
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
        className="relative w-full h-[196px] md:h-[224px] rounded-[24px] overflow-hidden bg-[#f0f4fa] shrink-0 touch-pan-y"
      >
        <AnimatePresence mode="popLayout" initial={false} custom={swipeDir}>
          <motion.img
            key={activeImage}
            custom={swipeDir}
            src={toCdnImageUrl(images[activeImage] ?? images[0])}
            alt={`${listing.title}${listing.category ? ` — ${listing.category.name}` : ""} в ${listing.location || "Бишкеке"}`}
            initial={{ opacity: 0, x: swipeDir * 36, scale: 1.03 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: swipeDir * -36, scale: 0.98 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="w-full h-full object-cover pointer-events-none"
            loading="lazy"
          />
        </AnimatePresence>

        {/* Top-right Arrow Button (real anchor for SEO crawlability) */}
        <a
          href={`/listings/${listing.id}`}
          onClick={(e) => e.preventDefault()}
          aria-label={listing.title}
          className="absolute top-[4px] right-[4px] size-[45px] rounded-[32px] bg-[#deeaff] flex items-center justify-center p-[8px]"
        >
          <img
            src="/figma/d5e0a.svg"
            alt=""
            className="size-[24px] rotate-180"
          />
        </a>

        {/* Top-left VIP / Home Visit Badge */}
        {(listing.author?.plan === "max" ||
          (listing.type === "service" && listing.home_visit)) && (
          <div className="absolute top-[8px] left-[8px] flex flex-col gap-[4px]">
            {listing.author?.plan === "max" && (
              <span className="px-[8px] py-[3px] rounded-full bg-[#007de4] text-white text-[12px] font-semibold shadow-sm">
                Рекомендуем
              </span>
            )}
            {listing.type === "service" && listing.home_visit && (
              <span className="px-[8px] py-[3px] rounded-full bg-white/95 text-[#007de4] text-[12px] font-semibold shadow-sm">
                Выезд на дом
              </span>
            )}
          </div>
        )}

        {/* Bottom Carousel Indicator Bars */}
        {indicatorCount > 1 && (
          <div className="absolute bottom-[8px] left-1/2 -translate-x-1/2 w-[100px] h-[6px] flex items-center gap-[2px]">
            {Array.from({ length: indicatorCount }).map((_, idx) => (
              <span
                key={idx}
                className={`h-[6px] rounded-[32px] bg-white transition-all duration-200 ${
                  idx === activeImage ? "flex-1" : "w-[19px] opacity-70"
                }`}
              />
            ))}
          </div>
        )}
      </div>

      {/* Card Content */}
      <div className="px-[8px] pt-[10px] pb-[12px] md:px-[12px] md:pt-[14px] md:pb-[16px] flex flex-col gap-[10px] md:gap-[12px] flex-1">
        {listing.type === "ad" ? (
          <div className="flex flex-col items-start gap-[6px] md:gap-[8px]">
            <div className="w-full flex items-center justify-between gap-[6px]">
              <div className="flex items-center gap-[4px] min-w-0 flex-wrap">
                {listing.category && (
                  <span className="border border-[#007de4] rounded-[24px] px-[6px] py-[2px] md:px-[10px] md:py-[4px] text-[13px] leading-[1.1] text-[#007de4] truncate max-w-full">
                    {listing.category.name}
                  </span>
                )}
                {microLabel && (
                  <span
                    className={`rounded-[24px] px-[6px] py-[2px] md:px-[8px] md:py-[3px] text-[11px] font-medium leading-[1.1] whitespace-nowrap ${
                      highSignalTag
                        ? "bg-[#e8f8ee] text-[#15803d]"
                        : "bg-[#f0f4fa] text-[#5e6a7d]"
                    }`}
                  >
                    {microLabel}
                  </span>
                )}
              </div>
              <button
                type="button"
                aria-label={fav ? "Убрать из избранного" : "В избранное"}
                onClick={(e) => {
                  e.stopPropagation();
                  toggleFavorite(listing.id);
                }}
                className={`size-[32px] rounded-full flex items-center justify-center shrink-0 transition-colors ${
                  fav
                    ? "bg-[#ffe8ed] text-[#e11d48]"
                    : "bg-[#f4f7fc] text-[#8a94a6] hover:text-[#e11d48]"
                }`}
              >
                <UiconHeart className="size-[16px]" filled={fav} />
              </button>
            </div>
            <div className="flex items-baseline gap-[3px] min-w-0 w-full">
              <span className="text-[20px] font-medium leading-none text-[#323232] tracking-[-0.02em] truncate">
                {formatPrice(listing.price)}
              </span>
              {listing.price !== null &&
                (listing.currency === "USD" ? (
                  <span className="text-[18px] font-medium text-[#323232] leading-none">
                    $
                  </span>
                ) : (
                  <img
                    src="/figma/90fcb.svg"
                    alt="сом"
                    className="h-[13px] w-[9px] object-contain shrink-0"
                  />
                ))}
            </div>
          </div>
        ) : (
          <div className="flex items-center justify-between gap-[6px]">
            <h3 className="text-[17px] font-medium leading-[1.15] text-[#323232] truncate">
              {listing.title}
            </h3>
            <button
              type="button"
              aria-label={fav ? "Убрать из избранного" : "В избранное"}
              onClick={(e) => {
                e.stopPropagation();
                toggleFavorite(listing.id);
              }}
              className={`size-[32px] rounded-full flex items-center justify-center shrink-0 transition-colors ${
                fav
                  ? "bg-[#ffe8ed] text-[#e11d48]"
                  : "bg-[#f4f7fc] text-[#8a94a6] hover:text-[#e11d48]"
              }`}
            >
              <UiconHeart className="size-[16px]" filled={fav} />
            </button>
          </div>
        )}

        <p className="text-[14px] leading-[1.25] text-[#323232] line-clamp-2 overflow-hidden">
          {listing.description}
        </p>
      </div>
    </motion.article>
  );
}
