import { z } from "zod";
import type { ListingType } from "@/types/database";

export interface AiListingSuggestion {
  title: string;
  description: string;
  category_id: number;
  age_group: "0-3m" | "3-6m" | "6-12m" | "1-2y" | "2-4y" | "4-7y" | "7-14y" | "all" | null;
  gender: "any" | "boy" | "girl";
  price: number | null;
  trust_tags: string[];
}

export interface AiAutofillResult {
  suggestion: AiListingSuggestion;
  provider: string;
  visionSummary?: string;
}

const VALID_AD_CATEGORIES = [1, 2, 3, 4, 5, 6, 7, 8];
const VALID_SERVICE_CATEGORIES = [9, 10, 11, 12, 13, 14, 15];

const VALID_AGES = [
  "0-3m",
  "3-6m",
  "6-12m",
  "1-2y",
  "2-4y",
  "4-7y",
  "7-14y",
  "all",
] as const;

const VALID_TRUST_TAGS = [
  "new_with_tag",
  "like_new",
  "no_stains",
  "hypo_washed",
  "pet_smoke_free",
  "bundle_deal",
  "barter_ok",
];

// Static system prompt kept unchanged at the start of requests to maximize DeepSeek Context Cache hits
const SYSTEM_PROMPT = `Ты помощник доски объявлений Kido Desk в Бишкеке. По описанию фото (или самому фото) заполни карточку строго в JSON без markdown и пояснений.
Ключи:
- "t": SEO-заголовок на русском (15-65 симв., конкретный товар/услуга, без слова "Продам")
- "d": живое понятное описание на русском (2-3 коротких предложения, упомяни состояние/назначение)
- "c": числовой ID категории:
  для ad: 1=Детская одежда, 2=Коляски и автокресла, 3=Подгузники и уход, 4=Игрушки и книги, 5=Детская мебель, 6=Питание и кормление, 7=Отдам даром, 8=Другое
  для service: 9=Педиатр и врачи, 10=Няня и присмотр, 11=Детский массаж, 12=Логопед и развитие, 13=Фотосессия, 14=Аниматоры и праздники, 15=Другие услуги
- "a": возраст ("0-3m"|"3-6m"|"6-12m"|"1-2y"|"2-4y"|"4-7y"|"7-14y"|"all")
- "g": пол ("any"|"boy"|"girl")
- "p": ориентировочная справедливая цена в сомах КР (целое число, или null если услуга/непонятно)
- "tags": массив из подходящих: "new_with_tag","like_new","bundle_deal" (для б/у не выдумывай "new_with_tag" без бирки; для service всегда [])`;

const rawResponseSchema = z.object({
  t: z.string().optional(),
  d: z.string().optional(),
  c: z.coerce.number().optional(),
  a: z.string().optional().nullable(),
  g: z.string().optional().nullable(),
  p: z.coerce.number().optional().nullable(),
  tags: z.array(z.string()).optional(),
});

function base64ToBytes(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function extractJsonObject(raw: string): string {
  const cleaned = raw.trim().replace(/^```json\s*/i, "").replace(/```$/, "").trim();
  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  if (start >= 0 && end > start) {
    return cleaned.slice(start, end + 1);
  }
  return cleaned;
}

function normalizeSuggestion(rawText: string, listingType: ListingType): AiListingSuggestion {
  let obj: unknown = {};
  try {
    obj = JSON.parse(extractJsonObject(rawText));
  } catch {
    throw new Error("Не удалось разобрать ответ ИИ");
  }

  const parsed = rawResponseSchema.parse(obj);
  const validCats =
    listingType === "ad" ? VALID_AD_CATEGORIES : VALID_SERVICE_CATEGORIES;
  const rawCat = parsed.c ? Math.round(parsed.c) : validCats[0];
  const categoryId = validCats.includes(rawCat) ? rawCat : validCats[0];

  const age =
    parsed.a && (VALID_AGES as readonly string[]).includes(parsed.a)
      ? (parsed.a as AiListingSuggestion["age_group"])
      : "all";

  const gender: "any" | "boy" | "girl" =
    parsed.g === "boy" || parsed.g === "girl" ? parsed.g : "any";

  const rawPrice =
    parsed.p !== null &&
    parsed.p !== undefined &&
    Number.isFinite(parsed.p) &&
    parsed.p > 0
      ? Math.round(parsed.p / 50) * 50
      : null;

  const tags =
    listingType === "ad" && Array.isArray(parsed.tags)
      ? parsed.tags.filter((t) => VALID_TRUST_TAGS.includes(t)).slice(0, 3)
      : [];

  const title = (parsed.t || "").trim().slice(0, 100);
  const description = (parsed.d || "").trim().slice(0, 1200);

  if (title.length < 3 || description.length < 10) {
    throw new Error("ИИ вернул слишком короткое описание");
  }

  return {
    title,
    description,
    category_id: categoryId,
    age_group: age,
    gender,
    price: listingType === "ad" ? rawPrice : null,
    trust_tags: tags,
  };
}

async function callCloudflareVisionModel(
  accountId: string,
  apiToken: string,
  model: string,
  imageBytes: number[]
): Promise<string> {
  const url = `https://api.cloudflare.com/client/v4/accounts/${accountId}/ai/run/${model}`;
  const payload = {
    prompt:
      "Describe this photo for a kids marketplace in 35 words max: item type, visible brand/text/size, color, condition (new with tag or used), estimated child age, boy/girl/unisex.",
    image: imageBytes,
    max_tokens: 120,
    temperature: 0.2,
  };

  let res = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(20000),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    // Automatically accept Meta Llama 3.2 Vision license if required once
    if (
      model.includes("llama-3.2") &&
      (errText.includes("agree") || errText.includes("5016"))
    ) {
      await fetch(url, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ prompt: "agree" }),
        signal: AbortSignal.timeout(10000),
      }).catch(() => {});

      res = await fetch(url, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(20000),
      });
    } else {
      throw new Error(`Cloudflare Vision error (${res.status}): ${errText.slice(0, 180)}`);
    }
  }

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(`Cloudflare Vision retry failed (${res.status}): ${errText.slice(0, 180)}`);
  }

  const json = (await res.json()) as {
    result?: { description?: string; response?: string };
  };
  const text = (json.result?.description || json.result?.response || "").trim();
  if (!text) {
    throw new Error("Cloudflare Vision returned empty text");
  }
  return text;
}

async function describeImageWithCloudflareVision(
  imageBase64: string,
  accountId: string,
  apiToken: string
): Promise<string> {
  const bytes = Array.from(base64ToBytes(imageBase64));
  try {
    return await callCloudflareVisionModel(
      accountId,
      apiToken,
      "@cf/meta/llama-3.2-11b-vision-instruct",
      bytes
    );
  } catch (err) {
    console.warn("[AI] Llama Vision failed, trying LLaVA fallback:", err);
    return callCloudflareVisionModel(
      accountId,
      apiToken,
      "@cf/llava-hf/llava-1.5-7b-hf",
      bytes
    );
  }
}

async function generateJsonWithDeepSeekChat(
  visionSummary: string,
  listingType: ListingType,
  apiKey: string
): Promise<string> {
  const res = await fetch("https://api.deepseek.com/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "deepseek-chat",
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        {
          role: "user",
          content: `Тип: ${listingType}. Описание фото: ${visionSummary}`,
        },
      ],
      response_format: { type: "json_object" },
      max_tokens: 260,
      temperature: 0.3,
    }),
    signal: AbortSignal.timeout(20000),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(`DeepSeek chat error (${res.status}): ${errText.slice(0, 180)}`);
  }

  const json = (await res.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const content = json.choices?.[0]?.message?.content?.trim() ?? "";
  if (!content) {
    throw new Error("DeepSeek returned empty content");
  }
  return content;
}

async function generateJsonWithCloudflareText(
  visionSummary: string,
  listingType: ListingType,
  accountId: string,
  apiToken: string
): Promise<string> {
  const url = `https://api.cloudflare.com/client/v4/accounts/${accountId}/ai/run/@cf/qwen/qwen2.5-72b-instruct`;
  const res = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        {
          role: "user",
          content: `Тип: ${listingType}. Описание фото: ${visionSummary}`,
        },
      ],
      max_tokens: 260,
      temperature: 0.3,
    }),
    signal: AbortSignal.timeout(20000),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(`Cloudflare text error (${res.status}): ${errText.slice(0, 180)}`);
  }

  const json = (await res.json()) as {
    result?: { response?: string };
  };
  const content = json.result?.response?.trim() ?? "";
  if (!content) {
    throw new Error("Cloudflare text returned empty response");
  }
  return content;
}

async function analyzeDirectlyWithDeepSeekFlash(
  imageBase64: string,
  listingType: ListingType,
  apiKey: string
): Promise<string> {
  const res = await fetch("https://api.deepseek.com/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "deepseek-flash",
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        {
          role: "user",
          content: [
            { type: "text", text: `Тип: ${listingType}. Проанализируй фото и верни JSON.` },
            {
              type: "image_url",
              image_url: { url: `data:image/jpeg;base64,${imageBase64}` },
            },
          ],
        },
      ],
      response_format: { type: "json_object" },
      max_tokens: 260,
      temperature: 0.3,
    }),
    signal: AbortSignal.timeout(25000),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(`DeepSeek flash error (${res.status}): ${errText.slice(0, 180)}`);
  }

  const json = (await res.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const content = json.choices?.[0]?.message?.content?.trim() ?? "";
  if (!content) {
    throw new Error("DeepSeek flash returned empty content");
  }
  return content;
}

export class AiNotConfiguredError extends Error {
  constructor() {
    super("AI_NOT_CONFIGURED");
    this.name = "AiNotConfiguredError";
  }
}

export async function runListingAutofill(params: {
  imageBase64: string;
  listingType: ListingType;
}): Promise<AiAutofillResult> {
  const cfAccountId = process.env.CLOUDFLARE_ACCOUNT_ID?.trim() || "";
  const cfApiToken = process.env.CLOUDFLARE_API_TOKEN?.trim() || "";
  const deepseekApiKey = process.env.DEEPSEEK_API_KEY?.trim() || "";

  // Preferred Variant 1: Free Cloudflare Vision -> text -> DeepSeek Chat (or CF Text fallback)
  if (cfAccountId && cfApiToken) {
    const visionSummary = await describeImageWithCloudflareVision(
      params.imageBase64,
      cfAccountId,
      cfApiToken
    );

    if (deepseekApiKey) {
      const raw = await generateJsonWithDeepSeekChat(
        visionSummary,
        params.listingType,
        deepseekApiKey
      );
      return {
        suggestion: normalizeSuggestion(raw, params.listingType),
        provider: "cf-vision+deepseek-chat",
        visionSummary,
      };
    }

    const raw = await generateJsonWithCloudflareText(
      visionSummary,
      params.listingType,
      cfAccountId,
      cfApiToken
    );
    return {
      suggestion: normalizeSuggestion(raw, params.listingType),
      provider: "cf-vision+cf-text",
      visionSummary,
    };
  }

  // Fallback when only DEEPSEEK_API_KEY is configured (before adding CF Workers AI token)
  if (deepseekApiKey) {
    const raw = await analyzeDirectlyWithDeepSeekFlash(
      params.imageBase64,
      params.listingType,
      deepseekApiKey
    );
    return {
      suggestion: normalizeSuggestion(raw, params.listingType),
      provider: "deepseek-flash",
    };
  }

  throw new AiNotConfiguredError();
}
