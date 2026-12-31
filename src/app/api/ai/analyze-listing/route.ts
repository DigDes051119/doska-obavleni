import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { listingTypeSchema } from "@/lib/validations/listing";
import { badRequest, ok, serverError, unauthorized } from "@/lib/api/response";
import {
  AiNotConfiguredError,
  AiPipelineError,
  runListingAutofill,
  type AiListingSuggestion,
} from "@/lib/ai/listing-autofill";
import { checkRateLimit, rateLimitResponse } from "@/lib/security";

export const dynamic = "force-dynamic";

const analyzeSchema = z.object({
  imageBase64: z
    .string()
    .trim()
    .min(100, "Изображение слишком маленькое")
    .max(350000, "Изображение слишком большое для анализа"),
  type: listingTypeSchema.default("ad"),
});

interface QuotaState {
  allowed: boolean;
  plan: string;
  used: number;
  limit: number;
  remaining: number;
  rate_limited: boolean;
  is_banned: boolean;
  ban_reason: string | null;
}

async function computeSha256Hex(input: string): Promise<string> {
  const bytes = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return unauthorized();
  }

  const { data, error } = await supabase.rpc("ai_check_quota", {
    p_user_id: user.id,
    p_feature: "listing_autofill",
  });

  if (error || !data) {
    return serverError("Не удалось проверить лимит ИИ");
  }

  return ok({ quota: data as QuotaState });
}

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return unauthorized();
  }

  const rl = checkRateLimit(`ai_analyze:${user.id}`, 10, 60 * 1000);
  if (!rl.allowed) {
    return rateLimitResponse(
      rl.retryAfterSec,
      "Слишком много запросов к ИИ. Подождите минуту."
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return badRequest("Некорректный JSON");
  }

  const parsed = analyzeSchema.safeParse(body);
  if (!parsed.success) {
    return badRequest("Не удалось прочитать фото для анализа", parsed.error.flatten());
  }

  const { imageBase64, type } = parsed.data;

  // Check plan quota & rate limit in Supabase
  const { data: quotaData, error: quotaErr } = await supabase.rpc(
    "ai_check_quota",
    {
      p_user_id: user.id,
      p_feature: "listing_autofill",
    }
  );

  if (quotaErr || !quotaData) {
    console.error("[POST /api/ai/analyze-listing] quota error:", quotaErr);
    return serverError("Не удалось проверить лимит ИИ");
  }

  const quota = quotaData as QuotaState;

  if (quota.is_banned) {
    return NextResponse.json(
      {
        error: `Ваш аккаунт заблокирован${quota.ban_reason ? `: ${quota.ban_reason}` : ""}`,
      },
      { status: 403 }
    );
  }

  // SHA-256 image cache lookup (re-analyzing identical photo costs $0 and 0 quota!)
  const imageHash = await computeSha256Hex(`${type}:${imageBase64}`);
  const { data: cachedResult } = await supabase.rpc("ai_get_cached_image", {
    p_hash: imageHash,
    p_listing_type: type,
  });

  if (cachedResult) {
    await supabase.rpc("ai_save_cache_and_log", {
      p_user_id: user.id,
      p_hash: imageHash,
      p_listing_type: type,
      p_result: cachedResult,
      p_provider: "cache",
      p_cached: true,
    });

    return ok({
      suggestion: cachedResult as AiListingSuggestion,
      cached: true,
      provider: "cache",
      quota: {
        plan: quota.plan,
        used: quota.used,
        limit: quota.limit,
        remaining: quota.remaining,
      },
    });
  }

  if (quota.rate_limited) {
    return NextResponse.json(
      { error: "Подождите 10 секунд перед следующим ИИ-анализом" },
      { status: 429 }
    );
  }

  if (!quota.allowed) {
    const planMsg =
      quota.plan === "free"
        ? `Вы использовали ${quota.limit} из ${quota.limit} бесплатных ИИ-заполнений по фото. Перейдите на Pro (30/мес) или Max (150/мес).`
        : `Вы исчерпали месячный лимит ИИ-заполнений (${quota.limit}/мес) на тарифе ${quota.plan.toUpperCase()}.`;
    return badRequest(planMsg, { limitReached: true, limitType: "ai_autofill" });
  }

  try {
    const result = await runListingAutofill({
      imageBase64,
      listingType: type,
    });

    await supabase.rpc("ai_save_cache_and_log", {
      p_user_id: user.id,
      p_hash: imageHash,
      p_listing_type: type,
      p_result: result.suggestion,
      p_provider: result.provider,
      p_cached: false,
    });

    return ok({
      suggestion: result.suggestion,
      cached: false,
      provider: result.provider,
      quota: {
        plan: quota.plan,
        used: quota.used + 1,
        limit: quota.limit,
        remaining: Math.max(0, quota.remaining - 1),
      },
    });
  } catch (err) {
    if (err instanceof AiNotConfiguredError) {
      return NextResponse.json(
        {
          error:
            "ИИ-автозаполнение пока не настроено на сервере (добавьте DEEPSEEK_API_KEY или Cloudflare Workers AI токен).",
        },
        { status: 503 }
      );
    }
    if (err instanceof AiPipelineError) {
      console.error(
        "[POST /api/ai/analyze-listing] pipeline error:",
        err.code,
        err.message
      );
      const userMessage =
        err.code === "CF_401" || err.code === "CF_403"
          ? `Ошибка доступа к Cloudflare Workers AI (${err.code}). Проверьте CLOUDFLARE_ACCOUNT_ID и права токена CLOUDFLARE_API_TOKEN (Workers AI Read/Write).`
          : err.code === "CF_429"
            ? "Превышен дневной бесплатный лимит Cloudflare Workers AI. Попробуйте позже."
            : `Не удалось проанализировать фото (${err.code}). Попробуйте ещё раз.`;
      return NextResponse.json(
        {
          error: userMessage,
          details: { code: err.code },
        },
        { status: err.status === 429 ? 429 : 502 }
      );
    }
    console.error("[POST /api/ai/analyze-listing] error:", err);
    return serverError("Не удалось проанализировать фото. Попробуйте ещё раз.");
  }
}
