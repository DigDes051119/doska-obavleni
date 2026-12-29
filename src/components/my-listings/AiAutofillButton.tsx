"use client";

import { useState, useEffect } from "react";
import { UiconCheck, UiconSparkles, UiconSpinner } from "@/components/ui/Uicons";
import { prepareAiImageBase64 } from "@/lib/image/toAiJpeg";
import type { AiListingSuggestion } from "@/lib/ai/listing-autofill";
import type { ListingType } from "@/types/database";

interface AiAutofillButtonProps {
  imageUrl?: string | null;
  type: ListingType;
  onApplied: (suggestion: AiListingSuggestion) => void;
  onLimitReached?: (message: string) => void;
  onError?: (message: string) => void;
}

interface QuotaInfo {
  plan: string;
  used: number;
  limit: number;
  remaining: number;
}

export function AiAutofillButton({
  imageUrl,
  type,
  onApplied,
  onLimitReached,
  onError,
}: AiAutofillButtonProps) {
  const [quota, setQuota] = useState<QuotaInfo | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [justApplied, setJustApplied] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/ai/analyze-listing", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (!cancelled && json?.quota) {
          setQuota(json.quota as QuotaInfo);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  if (!imageUrl) return null;

  async function handleAnalyze() {
    if (!imageUrl) return;
    setIsLoading(true);
    setJustApplied(false);

    try {
      const imageBase64 = await prepareAiImageBase64(imageUrl, 448, 0.72);
      const res = await fetch("/api/ai/analyze-listing", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ imageBase64, type }),
      });

      const json = (await res.json().catch(() => ({}))) as {
        suggestion?: AiListingSuggestion;
        quota?: QuotaInfo;
        error?: string;
        details?: { limitReached?: boolean };
      };

      if (json.quota) setQuota(json.quota);

      if (res.ok && json.suggestion) {
        onApplied(json.suggestion);
        setJustApplied(true);
        setTimeout(() => setJustApplied(false), 3000);
        return;
      }

      if (json.details?.limitReached) {
        onLimitReached?.(
          json.error || "Достигнут лимит ИИ-заполнений на вашем тарифе."
        );
        return;
      }

      onError?.(json.error || "Не удалось проанализировать фото.");
    } catch (err) {
      onError?.(
        err instanceof Error ? err.message : "Ошибка сети при анализе фото."
      );
    } finally {
      setIsLoading(false);
    }
  }

  const quotaText = quota
    ? `${quota.remaining}/${quota.limit}`
    : null;

  return (
    <button
      type="button"
      disabled={isLoading}
      onClick={handleAnalyze}
      className={`w-full h-[42px] px-[14px] rounded-[16px] text-[14px] font-medium flex items-center justify-center gap-[7px] transition-colors active:scale-[0.99] disabled:opacity-70 ${
        justApplied
          ? "bg-[#e8f8ee] text-[#15803d]"
          : "bg-[#deeaff] text-[#007de4] hover:bg-[#cfe2ff]"
      }`}
    >
      {isLoading ? (
        <>
          <UiconSpinner className="size-[16px] animate-spin shrink-0" />
          <span>Анализируем фото...</span>
        </>
      ) : justApplied ? (
        <>
          <UiconCheck className="size-[16px] shrink-0" />
          <span>Поля заполнены — проверьте детали</span>
        </>
      ) : (
        <>
          <UiconSparkles className="size-[16px] shrink-0" />
          <span>Заполнить с ИИ по фото</span>
          {quotaText && (
            <span className="px-[7px] py-[1px] rounded-full bg-white/80 text-[12px] font-semibold text-[#007de4]">
              {quotaText}
            </span>
          )}
        </>
      )}
    </button>
  );
}
