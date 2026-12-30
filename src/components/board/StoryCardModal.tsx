"use client";

import { useState, useEffect, useCallback } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  UiconCheck,
  UiconCopy,
  UiconCross,
  UiconDownload,
  UiconShare,
  UiconSparkles,
  UiconSpinner,
} from "@/components/ui/Uicons";
import { getAgeGroupLabel, getTrustTagLabel } from "@/lib/listing-features";
import { toCdnImageUrl } from "@/lib/storage/cdn";
import { SITE_URL } from "@/lib/seo";
import type { ListingWithDetails } from "@/types/database";

interface StoryCardModalProps {
  listing: ListingWithDetails | null;
  onClose: () => void;
}

type StoryTheme = "light" | "blue";

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const words = text.trim().split(/\s+/);
  const lines: string[] = [];
  let current = "";

  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width <= maxWidth) {
      current = test;
    } else {
      if (current) lines.push(current);
      current = word;
      if (lines.length === maxLines - 1) break;
    }
  }
  if (current && lines.length < maxLines) {
    let finalLine = current;
    if (
      lines.length === maxLines - 1 &&
      words.length > 0 &&
      ctx.measureText(finalLine).width > maxWidth
    ) {
      while (finalLine.length > 3 && ctx.measureText(finalLine + "…").width > maxWidth) {
        finalLine = finalLine.slice(0, -1);
      }
      finalLine = finalLine.trim() + "…";
    }
    lines.push(finalLine);
  }
  return lines;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

function formatPriceText(listing: ListingWithDetails): string {
  if (listing.price === null || listing.price === undefined) {
    return "Договорная";
  }
  const formatted = new Intl.NumberFormat("ru-RU").format(listing.price);
  return listing.currency === "USD" ? `${formatted} $` : `${formatted} сом`;
}

export function StoryCardModal({ listing, onClose }: StoryCardModalProps) {
  const [theme, setTheme] = useState<StoryTheme>("light");
  const [dataUrl, setDataUrl] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const generateStory = useCallback(
    async (target: ListingWithDetails, selectedTheme: StoryTheme) => {
      setIsGenerating(true);
      try {
        const W = 1080;
        const H = 1920;
        const canvas = document.createElement("canvas");
        canvas.width = W;
        canvas.height = H;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;

        // Background gradient
        const grad = ctx.createLinearGradient(0, 0, W, H);
        if (selectedTheme === "blue") {
          grad.addColorStop(0, "#0088f2");
          grad.addColorStop(0.55, "#0069cc");
          grad.addColorStop(1, "#004799");
        } else {
          grad.addColorStop(0, "#e9f1fc");
          grad.addColorStop(0.5, "#dce9fb");
          grad.addColorStop(1, "#cfe1fa");
        }
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, W, H);

        // Decorative soft circles
        ctx.save();
        ctx.fillStyle =
          selectedTheme === "blue"
            ? "rgba(255,255,255,0.08)"
            : "rgba(0,125,228,0.08)";
        ctx.beginPath();
        ctx.arc(960, 180, 260, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(100, 1740, 290, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // Header Brand Pill
        ctx.save();
        drawRoundedRect(ctx, 290, 108, 500, 86, 43);
        ctx.fillStyle =
          selectedTheme === "blue" ? "rgba(255,255,255,0.2)" : "#ffffff";
        ctx.fill();
        ctx.fillStyle = selectedTheme === "blue" ? "#ffffff" : "#007de4";
        ctx.font =
          "800 38px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("KIDO DESK · БИШКЕК", W / 2, 152);
        ctx.restore();

        // Main White Card
        const cardX = 82;
        const cardY = 248;
        const cardW = W - cardX * 2;
        const cardH = 1360;

        ctx.save();
        ctx.shadowColor = "rgba(0, 30, 80, 0.16)";
        ctx.shadowBlur = 64;
        ctx.shadowOffsetY = 24;
        drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 68);
        ctx.fillStyle = "#ffffff";
        ctx.fill();
        ctx.restore();

        // Photo Area
        const imgPad = 24;
        const imgX = cardX + imgPad;
        const imgY = cardY + imgPad;
        const imgW = cardW - imgPad * 2;
        const imgH = 820;

        ctx.save();
        drawRoundedRect(ctx, imgX, imgY, imgW, imgH, 52);
        ctx.fillStyle = "#eef3fa";
        ctx.fill();
        ctx.clip();

        const primaryUrl = target.images?.[0];
        const cdnUrl = primaryUrl ? toCdnImageUrl(primaryUrl) : "";
        const imageSrc = !cdnUrl
          ? "/figma/2a172.png"
          : cdnUrl.startsWith("/api/img/")
            ? cdnUrl
            : cdnUrl.startsWith("https://")
              ? `/api/image-proxy?url=${encodeURIComponent(cdnUrl)}`
              : cdnUrl;

        try {
          const img = await loadImage(imageSrc);
          const scale = Math.max(imgW / img.width, imgH / img.height);
          const drawW = img.width * scale;
          const drawH = img.height * scale;
          const dx = imgX + (imgW - drawW) / 2;
          const dy = imgY + (imgH - drawH) / 2;
          ctx.drawImage(img, dx, dy, drawW, drawH);
        } catch {
          try {
            const fallback = await loadImage("/figma/2a172.png");
            ctx.drawImage(fallback, imgX, imgY, imgW, imgH);
          } catch {
            // Keep light placeholder fill
          }
        }
        ctx.restore();

        // Category + Age pills on card below photo
        let cursorX = cardX + 54;
        let cursorY = imgY + imgH + 46;
        ctx.textAlign = "left";
        ctx.textBaseline = "middle";

        const pills: { text: string; bg: string; color: string }[] = [];
        if (target.category?.name) {
          pills.push({
            text: target.category.name,
            bg: "#deeaff",
            color: "#007de4",
          });
        }
        const ageLabel = getAgeGroupLabel(target.age_group, true);
        if (ageLabel && target.age_group !== "all") {
          pills.push({
            text: ageLabel,
            bg: "#f0f4fa",
            color: "#323232",
          });
        }

        ctx.font =
          "600 30px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
        for (const p of pills) {
          const tw = ctx.measureText(p.text).width;
          const pw = tw + 48;
          if (cursorX + pw > cardX + cardW - 54) break;
          drawRoundedRect(ctx, cursorX, cursorY, pw, 62, 31);
          ctx.fillStyle = p.bg;
          ctx.fill();
          ctx.fillStyle = p.color;
          ctx.fillText(p.text, cursorX + 24, cursorY + 32);
          cursorX += pw + 16;
        }

        cursorY += pills.length > 0 ? 116 : 24;

        // Price
        ctx.fillStyle = "#007de4";
        ctx.font =
          "800 72px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
        ctx.fillText(
          target.type === "ad" ? formatPriceText(target) : "Услуга в Бишкеке",
          cardX + 54,
          cursorY
        );
        cursorY += 76;

        // Title
        ctx.fillStyle = "#323232";
        ctx.font =
          "700 46px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
        const titleLines = wrapText(ctx, target.title, cardW - 108, 2);
        for (const line of titleLines) {
          ctx.fillText(line, cardX + 54, cursorY);
          cursorY += 58;
        }

        // Trust badges row (up to 2 lines/3 chips)
        const tagLabels = (target.trust_tags ?? [])
          .slice(0, 3)
          .map((t) => getTrustTagLabel(t, true))
          .filter((v): v is string => Boolean(v));

        if (tagLabels.length > 0) {
          cursorY += 12;
          let tx = cardX + 54;
          ctx.font =
            "600 26px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
          for (const lbl of tagLabels) {
            const full = `✓ ${lbl}`;
            const tw = ctx.measureText(full).width;
            const pw = tw + 36;
            if (tx + pw > cardX + cardW - 54) break;
            drawRoundedRect(ctx, tx, cursorY, pw, 50, 25);
            ctx.fillStyle = "#e8f8ee";
            ctx.fill();
            ctx.fillStyle = "#15803d";
            ctx.fillText(full, tx + 18, cursorY + 26);
            tx += pw + 12;
          }
          cursorY += 76;
        }

        // Location at card bottom
        if (target.location) {
          ctx.fillStyle = "#8a94a6";
          ctx.font =
            "500 32px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
          ctx.fillText(
            `📍 ${target.location}`,
            cardX + 54,
            cardY + cardH - 58
          );
        }

        // Bottom CTA Pill
        ctx.save();
        drawRoundedRect(ctx, 180, 1664, 720, 118, 59);
        ctx.fillStyle = selectedTheme === "blue" ? "#ffffff" : "#007de4";
        ctx.fill();
        ctx.fillStyle = selectedTheme === "blue" ? "#007de4" : "#ffffff";
        ctx.font =
          "700 40px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("Открыть на kido-desk.com.kg", W / 2, 1724);
        ctx.restore();

        // Small footer caption
        ctx.fillStyle =
          selectedTheme === "blue" ? "rgba(255,255,255,0.8)" : "#62748e";
        ctx.font =
          "500 28px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("Прикрепите стикер-ссылку в Stories ↑", W / 2, 1838);

        setDataUrl(canvas.toDataURL("image/png"));
      } finally {
        setIsGenerating(false);
      }
    },
    []
  );

  useEffect(() => {
    if (listing) {
      void generateStory(listing, theme);
    } else {
      setDataUrl(null);
    }
  }, [listing, theme, generateStory]);

  if (!listing || typeof document === "undefined") return null;

  const shareUrl = `${SITE_URL}/listings/${listing.id}`;

  function handleDownload() {
    if (!dataUrl || !listing) return;
    const a = document.createElement("a");
    a.href = dataUrl;
    a.download = `kido-story-${listing.id.slice(0, 8)}.png`;
    document.body.appendChild(a);
    a.click();
    a.remove();
  }

  async function handleShare() {
    if (!dataUrl || !listing) return;
    try {
      const res = await fetch(dataUrl);
      const blob = await res.blob();
      const file = new File([blob], `kido-story-${listing.id.slice(0, 8)}.png`, {
        type: "image/png",
      });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: listing.title,
          text: `${listing.title} — ${shareUrl}`,
        });
        return;
      }
    } catch {
      // User cancelled or share unsupported
    }
    handleDownload();
  }

  async function handleCopyLink() {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      // Ignore clipboard errors
    }
  }

  return createPortal(
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="fixed inset-0 bg-black/40 backdrop-blur-[4px] z-[120]"
      />
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 16 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 16 }}
        transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
        className="fixed inset-x-[16px] top-1/2 -translate-y-1/2 mx-auto w-auto max-w-[400px] max-h-[92dvh] bg-white rounded-[28px] z-[120] flex flex-col overflow-hidden shadow-2xl"
      >
        <div className="px-[20px] pt-[18px] pb-[12px] flex items-center justify-between border-b border-[#f0f4fa] shrink-0">
          <div className="flex items-center gap-[10px]">
            <div className="size-[36px] rounded-full bg-[#deeaff] text-[#007de4] flex items-center justify-center shrink-0">
              <UiconSparkles className="size-[18px]" />
            </div>
            <div>
              <h2 className="text-[18px] font-semibold text-[#323232] leading-tight">
                Для Instagram Stories
              </h2>
              <p className="text-[13px] text-[#8a94a6]">
                Формат 9:16 · готово к публикации
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть"
            className="size-[34px] rounded-full bg-[#f0f4fa] flex items-center justify-center text-[#323232]"
          >
            <UiconCross className="size-[18px]" />
          </button>
        </div>

        <div className="overflow-y-auto no-scrollbar px-[20px] py-[16px] space-y-[14px]">
          {/* Theme Switcher */}
          <div className="h-[40px] bg-[#f0f4fa] rounded-full p-[4px] flex items-center">
            <button
              type="button"
              onClick={() => setTheme("light")}
              className={`flex-1 h-full rounded-full text-[14px] font-medium transition-colors ${
                theme === "light"
                  ? "bg-white text-[#007de4] shadow-sm"
                  : "text-[#323232]"
              }`}
            >
              Светлая Kido
            </button>
            <button
              type="button"
              onClick={() => setTheme("blue")}
              className={`flex-1 h-full rounded-full text-[14px] font-medium transition-colors ${
                theme === "blue"
                  ? "bg-[#007de4] text-white shadow-sm"
                  : "text-[#323232]"
              }`}
            >
              Яркая синяя
            </button>
          </div>

          {/* 9:16 Preview */}
          <div className="relative mx-auto w-[210px] aspect-[9/16] rounded-[20px] overflow-hidden bg-[#f0f4fa] shadow-[0_8px_28px_rgba(0,30,80,0.12)] flex items-center justify-center">
            {isGenerating || !dataUrl ? (
              <UiconSpinner className="size-[28px] text-[#007de4] animate-spin" />
            ) : (
              <img
                src={dataUrl}
                alt="Превью карточки для Stories"
                className="w-full h-full object-cover"
              />
            )}
          </div>

          {/* Action Buttons */}
          <div className="space-y-[8px]">
            <div className="grid grid-cols-2 gap-[8px]">
              <button
                type="button"
                disabled={!dataUrl || isGenerating}
                onClick={handleDownload}
                className="h-[46px] rounded-full bg-[#007de4] text-white text-[15px] font-medium flex items-center justify-center gap-[6px] disabled:opacity-50"
              >
                <UiconDownload className="size-[16px]" />
                Скачать
              </button>
              <button
                type="button"
                disabled={!dataUrl || isGenerating}
                onClick={handleShare}
                className="h-[46px] rounded-full bg-[#deeaff] text-[#007de4] text-[15px] font-medium flex items-center justify-center gap-[6px] disabled:opacity-50"
              >
                <UiconShare className="size-[16px]" />
                Поделиться
              </button>
            </div>

            <button
              type="button"
              onClick={handleCopyLink}
              className="w-full h-[42px] rounded-full bg-[#f4f7fc] text-[#323232] text-[14px] font-medium flex items-center justify-center gap-[6px] hover:bg-[#edf2fa] transition-colors"
            >
              {copiedLink ? (
                <>
                  <UiconCheck className="size-[15px] text-[#16a34a]" />
                  Ссылка скопирована для стикера
                </>
              ) : (
                <>
                  <UiconCopy className="size-[15px] text-[#8a94a6]" />
                  Скопировать ссылку на объявление
                </>
              )}
            </button>
          </div>
        </div>
      </motion.div>
    </AnimatePresence>,
    document.body
  );
}
