"use client";

import { useState, useEffect, use } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { ArrowLeft, MapPin, Phone, User as UserIcon, Loader2 } from "lucide-react";
import type { ListingWithDetails } from "@/types/database";

function getDemoListing(id: string): ListingWithDetails | null {
  if (!id.startsWith("demo-")) return null;
  const isService = id.startsWith("demo-service-");
  return {
    id,
    user_id: "demo-user",
    category_id: isService ? 8 : 1,
    type: isService ? "service" : "ad",
    title: isService ? "Педиатр" : "Коляска Тутис 2 в 1",
    description:
      "Продаем коляску Тутис 2 в 1 очень мягкая подвеска брали за 75к. В отличном состоянии, использовалась бережно.",
    price: isService ? null : 75000,
    currency: "KZT",
    location: "Алматы",
    images: [
      "https://images.unsplash.com/photo-1519689680058-324335c77eba?w=600&q=80",
      "https://images.unsplash.com/photo-1519689680058-324335c77eba?w=600&q=80",
      "https://images.unsplash.com/photo-1519689680058-324335c77eba?w=600&q=80",
    ],
    status: "active",
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    category: isService
      ? { id: 8, slug: "health", name: "Здоровье", icon: "heart" }
      : { id: 1, slug: "kids", name: "Детское", icon: "baby" },
    author: {
      id: "demo-user",
      full_name: isService ? "Клиника" : "Алия",
      avatar_url: null,
      phone: "+7 700 000 00 00",
      city: "Алматы",
    },
  };
}

export default function ListingDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();
  const [listing, setListing] = useState<ListingWithDetails | null>(() =>
    getDemoListing(id)
  );
  const [activeImage, setActiveImage] = useState(0);
  const [isLoading, setIsLoading] = useState(!id.startsWith("demo-"));

  useEffect(() => {
    if (id.startsWith("demo-")) return;
    let cancelled = false;
    async function load() {
      try {
        const res = await fetch(`/api/listings/${id}`);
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
      ? `${new Intl.NumberFormat("ru-RU").format(listing.price)} ₸`
      : "Договорная";

  return (
    <motion.div
      initial={{ opacity: 0, filter: "blur(6px)" }}
      animate={{ opacity: 1, filter: "blur(0px)" }}
      transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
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

        {/* Author Card */}
        <div className="bg-white rounded-[24px] p-[14px] flex items-center justify-between shadow-[0_2px_12px_rgba(0,30,80,0.03)]">
          <div className="flex items-center gap-[10px]">
            <div className="size-[42px] rounded-full bg-[#deeaff] flex items-center justify-center text-[#007de4] overflow-hidden">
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
            <div>
              <p className="text-[14px] font-medium text-[#323232]">
                {listing.author?.full_name || "Пользователь"}
              </p>
              <p className="text-[11px] text-[#8a94a6]">
                {listing.author?.city || listing.location || "На сайте"}
              </p>
            </div>
          </div>

          {listing.author?.phone && (
            <a
              href={`tel:${listing.author.phone}`}
              className="h-[40px] px-[16px] rounded-full bg-[#007de4] text-white text-[13px] font-medium flex items-center gap-[6px]"
            >
              <Phone className="size-[14px]" />
              Позвонить
            </a>
          )}
        </div>
      </main>
    </motion.div>
  );
}
