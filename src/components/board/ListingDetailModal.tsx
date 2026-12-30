"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, MapPin, Phone, User as UserIcon } from "lucide-react";
import { toCdnImageUrl } from "@/lib/storage/cdn";
import type { ListingWithDetails } from "@/types/database";

interface ListingDetailModalProps {
  listing: ListingWithDetails | null;
  onClose: () => void;
}

export function ListingDetailModal({ listing, onClose }: ListingDetailModalProps) {
  const [activeImage, setActiveImage] = useState(0);

  if (!listing) return null;

  const images =
    listing.images && listing.images.length > 0
      ? listing.images
      : ["https://images.unsplash.com/photo-1519689680058-324335c77eba?w=600&q=80"];

  const formattedPrice =
    listing.price !== null && listing.price !== undefined
      ? `${new Intl.NumberFormat("ru-RU").format(listing.price)} ₸`
      : "Договорная";

  return (
    <AnimatePresence>
      <motion.div
        key="detail-backdrop"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="fixed inset-0 bg-black/30 backdrop-blur-[3px] z-50"
      />
      <motion.div
        key="detail-sheet"
        initial={{ y: "100%" }}
        animate={{ y: 0 }}
        exit={{ y: "100%" }}
        transition={{ type: "spring", stiffness: 360, damping: 32 }}
        drag="y"
        dragConstraints={{ top: 0, bottom: 0 }}
        dragElastic={{ top: 0, bottom: 0.45 }}
        onDragEnd={(_, info) => {
          if (info.offset.y > 100 || info.velocity.y > 400) {
            onClose();
          }
        }}
        className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[393px] max-h-[90dvh] bg-white rounded-t-[32px] z-50 flex flex-col overflow-hidden shadow-2xl"
      >
        {/* Drag Handle */}
        <div className="pt-[10px] pb-[6px] flex justify-center shrink-0">
          <div className="w-[36px] h-[4px] bg-[#e2e8f0] rounded-full" />
        </div>

        {/* Sticky Sheet Header */}
        <div className="shrink-0 flex items-center justify-between gap-[10px] px-[16px] pb-[10px] border-b border-[#f0f4fa]">
          <h2 className="text-[17px] font-semibold text-[#323232] truncate">
            {listing.title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть"
            className="size-[34px] rounded-full bg-[#f0f4fa] flex items-center justify-center text-[#323232] shrink-0"
          >
            <X className="size-[17px]" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="overflow-y-auto no-scrollbar px-[16px] pt-[12px] pb-[28px]">
          {/* Image Gallery */}
          <div className="relative w-full h-[260px] rounded-[24px] overflow-hidden bg-[#f0f4fa] mb-[14px]">
            <img
              src={toCdnImageUrl(images[activeImage] ?? images[0])}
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

          {/* Price / Title & Category */}
          <div className="flex items-start justify-between gap-[10px] mb-[8px]">
            <div>
              {listing.type === "ad" ? (
                <div className="text-[26px] font-semibold text-[#323232] leading-tight">
                  {formattedPrice}
                </div>
              ) : null}
              <h2
                className={`${
                  listing.type === "ad"
                    ? "text-[18px] font-medium mt-[2px]"
                    : "text-[22px] font-semibold"
                } text-[#323232]`}
              >
                {listing.title}
              </h2>
            </div>

            {listing.category && (
              <span className="border border-[#007de4] rounded-[24px] px-[10px] py-[4px] text-[13px] font-medium text-[#007de4] shrink-0">
                {listing.category.name}
              </span>
            )}
          </div>

          {/* Location */}
          {listing.location && (
            <div className="flex items-center gap-[5px] text-[14px] text-[#8a94a6] mb-[12px]">
              <MapPin className="size-[14px]" />
              <span>{listing.location}</span>
            </div>
          )}

          {/* Description */}
          <p className="text-[16px] leading-[1.45] text-[#323232] whitespace-pre-line mb-[20px]">
            {listing.description}
          </p>

          {/* Author Card */}
          <div className="bg-[#f4f7fc] rounded-[20px] p-[12px] flex items-center justify-between">
            <div className="flex items-center gap-[10px]">
              <div className="size-[40px] rounded-full bg-[#deeaff] flex items-center justify-center text-[#007de4] overflow-hidden">
                {listing.author?.avatar_url ? (
                  <img
                    src={toCdnImageUrl(listing.author.avatar_url)}
                    alt={listing.author.full_name ?? "Автор"}
                    className="size-full object-cover"
                  />
                ) : (
                  <UserIcon className="size-[18px]" />
                )}
              </div>
              <div>
                <p className="text-[15px] font-medium text-[#323232]">
                  {listing.author?.full_name || "Пользователь"}
                </p>
                <p className="text-[13px] text-[#8a94a6]">
                  {listing.author?.city || listing.location || "На сайте"}
                </p>
              </div>
            </div>

            {listing.author?.phone && (
              <a
                href={`tel:${listing.author.phone}`}
                className="h-[38px] px-[14px] rounded-full bg-[#007de4] text-white text-[14px] font-medium flex items-center gap-[6px]"
              >
                <Phone className="size-[14px]" />
                Позвонить
              </a>
            )}
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
