"use client";

import { useState, useMemo, useEffect } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  UiconCheck,
  UiconComment,
  UiconCopy,
  UiconCross,
  UiconShare,
} from "@/components/ui/Uicons";
import { SITE_URL } from "@/lib/seo";

const FAVORITES_PRESETS = [
  "Посмотри, что я выбрала для малыша",
  "Какую коляску берём?",
  "Что из этого купить?",
];

const SINGLE_PRESETS = [
  "Посмотри это объявление на Kido Desk",
  "Как тебе такой вариант?",
  "Берём?",
];

interface FamilyShareSheetProps {
  isOpen: boolean;
  onClose: () => void;
  listingIds: string[];
  singleListing?: { id: string; title: string };
}

export function FamilyShareSheet({
  isOpen,
  onClose,
  listingIds,
  singleListing,
}: FamilyShareSheetProps) {
  const [mode, setMode] = useState<"single" | "favorites">(
    singleListing ? "single" : "favorites"
  );
  const [note, setNote] = useState(
    singleListing ? SINGLE_PRESETS[0] : FAVORITES_PRESETS[0]
  );
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const nextMode = singleListing ? "single" : "favorites";
    setMode(nextMode);
    setNote(nextMode === "single" ? SINGLE_PRESETS[0] : FAVORITES_PRESETS[0]);
    setCopied(false);
  }, [isOpen, singleListing]);

  const activePresets =
    mode === "single" ? SINGLE_PRESETS : FAVORITES_PRESETS;

  const shareUrl = useMemo(() => {
    const base =
      typeof window !== "undefined" ? window.location.origin : SITE_URL;
    if (mode === "single" && singleListing) {
      return `${base}/listings/${singleListing.id}`;
    }
    if (listingIds.length === 0) return "";
    const params = new URLSearchParams({
      ids: listingIds.slice(0, 30).join(","),
    });
    if (note.trim()) params.set("note", note.trim());
    return `${base}/favorites?${params.toString()}`;
  }, [mode, singleListing, listingIds, note]);

  function handleSwitchMode(next: "single" | "favorites") {
    setMode(next);
    setNote(next === "single" ? SINGLE_PRESETS[0] : FAVORITES_PRESETS[0]);
    setCopied(false);
  }

  function handleWhatsAppShare() {
    if (!shareUrl) return;
    const fallbackText =
      mode === "single" && singleListing
        ? singleListing.title
        : "Посмотри подборку на Kido Desk";
    const text = `${note.trim() || fallbackText}\n${shareUrl}`;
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
      // Ignore clipboard errors
    }
  }

  if (typeof document === "undefined") return null;

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/30 backdrop-blur-[3px] z-[115]"
          />
          <motion.div
            initial={{ y: "100%", opacity: 0.9 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: "100%", opacity: 0.9 }}
            transition={{ type: "spring", stiffness: 360, damping: 32 }}
            drag="y"
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 0.45 }}
            onDragEnd={(_, info) => {
              if (info.offset.y > 100 || info.velocity.y > 400) {
                onClose();
              }
            }}
            className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[430px] md:bottom-auto md:top-1/2 md:-translate-y-1/2 md:max-w-[460px] md:rounded-[28px] max-h-[90dvh] bg-white rounded-t-[28px] z-[115] flex flex-col overflow-hidden shadow-2xl"
          >
            <div className="md:hidden pt-[10px] pb-[4px] flex justify-center shrink-0">
              <div className="w-[36px] h-[4px] bg-[#e2e8f0] rounded-full" />
            </div>

            <div className="px-[20px] pt-[12px] md:pt-[20px] pb-[12px] flex items-center justify-between border-b border-[#f0f4fa] shrink-0">
              <div className="flex items-center gap-[10px] min-w-0">
                <div className="size-[38px] rounded-full bg-[#deeaff] text-[#007de4] flex items-center justify-center shrink-0">
                  <UiconShare className="size-[18px]" />
                </div>
                <div className="min-w-0">
                  <h2 className="text-[18px] font-semibold text-[#323232] leading-tight truncate">
                    {mode === "single"
                      ? "Поделиться объявлением"
                      : "Отправить мужу / бабушке"}
                  </h2>
                  <p className="text-[14px] text-[#8a94a6] truncate">
                    {mode === "single"
                      ? "Отправьте ссылку в WhatsApp или скопируйте"
                      : "Выбранные карточки откроются по одной ссылке"}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Закрыть"
                className="size-[34px] rounded-full bg-[#f0f4fa] flex items-center justify-center text-[#323232] shrink-0"
              >
                <UiconCross className="size-[18px]" />
              </button>
            </div>

            <div className="overflow-y-auto no-scrollbar px-[20px] py-[16px] space-y-[12px]">
              {singleListing && listingIds.length > 0 && (
                <div className="h-[42px] bg-[#f0f4fa] rounded-full p-[4px] flex items-center">
                  <button
                    type="button"
                    onClick={() => handleSwitchMode("single")}
                    className={`flex-1 h-full rounded-full text-[14px] font-medium transition-colors ${
                      mode === "single"
                        ? "bg-white text-[#007de4] shadow-sm"
                        : "text-[#323232]"
                    }`}
                  >
                    Это объявление
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSwitchMode("favorites")}
                    className={`flex-1 h-full rounded-full text-[14px] font-medium transition-colors ${
                      mode === "favorites"
                        ? "bg-white text-[#007de4] shadow-sm"
                        : "text-[#323232]"
                    }`}
                  >
                    Избранное ({listingIds.length})
                  </button>
                </div>
              )}

              <div className="flex flex-wrap gap-[6px]">
                {activePresets.map((preset) => (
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
                placeholder="Подпись к сообщению..."
                maxLength={120}
                className="w-full h-[46px] px-[16px] rounded-[16px] bg-[#f4f7fc] text-[15px] text-[#323232] placeholder:text-[#8a94a6] focus:outline-none focus:ring-2 focus:ring-[#007de4]/30"
              />

              <div className="space-y-[8px] pt-[4px]">
                <button
                  type="button"
                  onClick={handleWhatsAppShare}
                  className="w-full h-[48px] px-[18px] rounded-full bg-[#16a34a] text-white text-[15.5px] font-medium flex items-center justify-center gap-[8px] shadow-[0_4px_14px_rgba(22,163,74,0.22)] active:scale-95 transition-transform"
                >
                  <UiconComment className="size-[18px]" />
                  Отправить в WhatsApp
                </button>
                <button
                  type="button"
                  onClick={handleCopyLink}
                  className="w-full h-[46px] px-[20px] rounded-full bg-[#deeaff] text-[#007de4] text-[15px] font-medium flex items-center justify-center gap-[6px] active:scale-95 transition-transform"
                >
                  {copied ? (
                    <>
                      <UiconCheck className="size-[18px]" />
                      Скопировано
                    </>
                  ) : (
                    <>
                      <UiconCopy className="size-[18px]" />
                      Скопировать ссылку
                    </>
                  )}
                </button>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>,
    document.body
  );
}
