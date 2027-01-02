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

export class AiNotConfiguredError extends Error {
  constructor() {
    super("AI_NOT_CONFIGURED");
    this.name = "AiNotConfiguredError";
  }
}

export class AiPipelineError extends Error {
  readonly code: string;
  readonly status?: number;

  constructor(code: string, message: string, status?: number) {
    super(message);
    this.name = "AiPipelineError";
    this.code = code;
    this.status = status;
  }
}

const VALID_AD_CATEGORIES = [1, 2, 3, 4, 5, 6, 7, 8, 16];
const VALID_SERVICE_CATEGORIES = [9, 10, 11, 12, 13, 14, 15];

const CATEGORY_NAME_TO_ID: Record<string, number> = {
  "детская одежда": 1,
  "одежда": 1,
  "обувь": 1,
  "коляски и автокресла": 2,
  "коляски": 2,
  "автокресла": 2,
  "подгузники и уход": 3,
  "подгузники": 3,
  "уход": 3,
  "игрушки и книги": 4,
  "игрушки": 4,
  "книги": 4,
  "детская мебель": 5,
  "мебель": 5,
  "питание и кормление": 6,
  "питание": 6,
  "кормление": 6,
  "отдам даром": 7,
  "даром": 7,
  "для мам": 16,
  "мамам": 16,
  "беременным": 16,
  "роддом": 16,
  "кормящим": 16,
  "другое": 8,
  "педиатр и врачи": 9,
  "педиатр": 9,
  "врачи": 9,
  "няня и присмотр": 10,
  "няня": 10,
  "детский массаж": 11,
  "массаж": 11,
  "логопед и развитие": 12,
  "логопед": 12,
  "фотосессия": 13,
  "аниматоры и праздники": 14,
  "аниматоры": 14,
  "другие услуги": 15,
};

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

const CF_VISION_MODELS = [
  "@cf/mistralai/mistral-small-3.1-24b-instruct",
  "@cf/meta/llama-4-scout-17b-16e-instruct",
  "@cf/meta/llama-3.2-11b-vision-instruct",
] as const;

const CF_TEXT_MODELS = [
  "@cf/meta/llama-3.3-70b-instruct-fp8-fast",
  "@cf/mistralai/mistral-small-3.1-24b-instruct",
] as const;

// Static system prompt kept unchanged at the start of requests to maximize DeepSeek Context Cache hits
const SYSTEM_PROMPT = `Ты помощник доски объявлений Kido Desk в Бишкеке. По описанию фото (или самому фото) заполни карточку строго в JSON без markdown и пояснений.
Ключи:
- "t": SEO-заголовок на русском (15-65 симв., конкретный товар/услуга, без слова "Продам")
- "d": живое понятное описание на русском (2-3 коротких предложения, упомяни состояние/назначение)
- "c": числовой ID категории:
  для ad: 1=Детская одежда, 2=Коляски и автокресла, 3=Подгузники и уход, 4=Игрушки и книги, 5=Детская мебель, 6=Питание и кормление, 7=Отдам даром, 8=Другое, 16=Для мам
  для service: 9=Педиатр и врачи, 10=Няня и присмотр, 11=Детский массаж, 12=Логопед и развитие, 13=Фотосессия, 14=Аниматоры и праздники, 15=Другие услуги
- "a": возраст ("0-3m"|"3-6m"|"6-12m"|"1-2y"|"2-4y"|"4-7y"|"7-14y"|"all")
- "g": пол ("any"|"boy"|"girl")
- "p": ориентировочная справедливая цена в сомах КР (целое число, или null если услуга/непонятно)
- "tags": массив из подходящих: "new_with_tag","like_new","bundle_deal" (для б/у не выдумывай "new_with_tag" без бирки; для service всегда [])`;

function extractJsonObject(raw: string): string {
  const cleaned = raw
    .trim()
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/```$/, "")
    .trim();
  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  if (start >= 0 && end > start) {
    return cleaned.slice(start, end + 1);
  }
  return cleaned;
}

function parseCategoryId(raw: unknown, listingType: ListingType): number {
  const validCats =
    listingType === "ad" ? VALID_AD_CATEGORIES : VALID_SERVICE_CATEGORIES;

  if (typeof raw === "number" && Number.isFinite(raw)) {
    const rounded = Math.round(raw);
    if (validCats.includes(rounded)) return rounded;
  }

  if (typeof raw === "string") {
    const trimmed = raw.trim();
    if (trimmed.length > 0) {
      const numeric = Number(trimmed);
      if (Number.isFinite(numeric)) {
        const rounded = Math.round(numeric);
        if (validCats.includes(rounded)) return rounded;
      }
      const lower = trimmed.toLowerCase();
      if (lower in CATEGORY_NAME_TO_ID && validCats.includes(CATEGORY_NAME_TO_ID[lower])) {
        return CATEGORY_NAME_TO_ID[lower];
      }
      for (const [key, id] of Object.entries(CATEGORY_NAME_TO_ID)) {
        if (lower.includes(key) && validCats.includes(id)) {
          return id;
        }
      }
    }
  }

  return validCats[0];
}

function parsePrice(raw: unknown, listingType: ListingType): number | null {
  if (listingType !== "ad" || raw === null || raw === undefined) {
    return null;
  }

  if (typeof raw === "number" && Number.isFinite(raw) && raw > 0) {
    return Math.round(raw / 50) * 50;
  }

  if (typeof raw === "string") {
    const normalized = raw.replace(/\s+/g, "").replace(/,/g, ".");
    const matches = normalized.match(/\d+(?:\.\d+)?/g);
    if (matches && matches.length === 1) {
      const num = Number(matches[0]);
      if (Number.isFinite(num) && num > 0) {
        return Math.round(num / 50) * 50;
      }
    }
  }

  return null;
}

function normalizeSuggestion(rawText: string, listingType: ListingType): AiListingSuggestion {
  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(extractJsonObject(rawText));
  } catch {
    throw new AiPipelineError("PARSE_JSON", "Не удалось разобрать ответ ИИ");
  }

  if (!parsedJson || typeof parsedJson !== "object" || Array.isArray(parsedJson)) {
    throw new AiPipelineError("PARSE_JSON", "ИИ вернул некорректный формат JSON");
  }

  const obj = parsedJson as Record<string, unknown>;

  const rawTitle =
    typeof obj.t === "string"
      ? obj.t
      : typeof obj.title === "string"
        ? obj.title
        : "";
  const rawDescription =
    typeof obj.d === "string"
      ? obj.d
      : typeof obj.description === "string"
        ? obj.description
        : "";

  const title = rawTitle.trim().slice(0, 100);
  const description = rawDescription.trim().slice(0, 1200);

  if (title.length < 3 || description.length < 10) {
    throw new AiPipelineError("PARSE_SHORT", "ИИ вернул слишком короткое описание");
  }

  const categoryId = parseCategoryId(obj.c ?? obj.category_id, listingType);

  const rawAge = typeof obj.a === "string" ? obj.a.trim() : typeof obj.age_group === "string" ? obj.age_group.trim() : "";
  const age: AiListingSuggestion["age_group"] = (VALID_AGES as readonly string[]).includes(rawAge)
    ? (rawAge as AiListingSuggestion["age_group"])
    : "all";

  const rawGender = typeof obj.g === "string" ? obj.g.trim() : typeof obj.gender === "string" ? obj.gender.trim() : "";
  const gender: "any" | "boy" | "girl" =
    rawGender === "boy" || rawGender === "girl" ? rawGender : "any";

  const price = parsePrice(obj.p ?? obj.price, listingType);

  const rawTags = obj.tags ?? obj.trust_tags;
  const tags =
    listingType === "ad" && Array.isArray(rawTags)
      ? rawTags
          .filter((t): t is string => typeof t === "string" && VALID_TRUST_TAGS.includes(t))
          .slice(0, 3)
      : [];

  return {
    title,
    description,
    category_id: categoryId,
    age_group: age,
    gender,
    price,
    trust_tags: tags,
  };
}

function extractChatText(json: unknown): string {
  if (!json || typeof json !== "object") return "";
  const root = json as Record<string, unknown>;

  const extractFromChoices = (choices: unknown): string => {
    if (!Array.isArray(choices) || choices.length === 0) return "";
    const first = choices[0] as Record<string, unknown> | undefined;
    const message = first?.message as Record<string, unknown> | undefined;
    const content = message?.content;

    if (typeof content === "string") {
      return content.trim();
    }
    if (Array.isArray(content)) {
      return content
        .map((part) => {
          if (typeof part === "string") return part;
          if (part && typeof part === "object") {
            const p = part as Record<string, unknown>;
            if (p.type === "text" && typeof p.text === "string") {
              return p.text;
            }
          }
          return "";
        })
        .join(" ")
        .trim();
    }
    return "";
  };

  const openAiText = extractFromChoices(root.choices);
  if (openAiText) return openAiText;

  if (root.result && typeof root.result === "object") {
    const resObj = root.result as Record<string, unknown>;
    if (typeof resObj.response === "string" && resObj.response.trim()) {
      return resObj.response.trim();
    }
    if (typeof resObj.description === "string" && resObj.description.trim()) {
      return resObj.description.trim();
    }
    const nestedChoicesText = extractFromChoices(resObj.choices);
    if (nestedChoicesText) return nestedChoicesText;
  }

  return "";
}

function isTimeoutError(err: unknown): boolean {
  return (
    err instanceof Error &&
    (err.name === "TimeoutError" || err.name === "AbortError")
  );
}

async function callCloudflareOpenAiChat(
  accountId: string,
  apiToken: string,
  body: Record<string, unknown>,
  timeoutMs = 20000
): Promise<string> {
  const url = `https://api.cloudflare.com/client/v4/accounts/${accountId}/ai/v1/chat/completions`;
  let res: Response;
  try {
    res = await fetch(url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch (err) {
    if (isTimeoutError(err)) {
      throw new AiPipelineError("TIMEOUT", "Cloudflare Workers AI request timed out");
    }
    throw new AiPipelineError("CF_NETWORK", "Cloudflare Workers AI network error");
  }

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    const code =
      res.status === 401
        ? "CF_401"
        : res.status === 403
          ? "CF_403"
          : res.status === 429
            ? "CF_429"
            : `CF_${res.status}`;
    throw new AiPipelineError(
      code,
      `Cloudflare Workers AI error (${res.status}): ${errText.slice(0, 180)}`,
      res.status
    );
  }

  const json = (await res.json()) as unknown;
  const text = extractChatText(json);
  if (!text) {
    throw new AiPipelineError("CF_EMPTY", "Cloudflare Workers AI returned empty text");
  }
  return text;
}

async function acceptLlamaLicenseOnce(
  accountId: string,
  apiToken: string,
  model: string
): Promise<void> {
  const url = `https://api.cloudflare.com/client/v4/accounts/${accountId}/ai/run/${model}`;
  await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ prompt: "agree" }),
    signal: AbortSignal.timeout(10000),
  }).catch(() => {});
}

async function describeImageWithCloudflareVision(
  imageBase64: string,
  accountId: string,
  apiToken: string
): Promise<string> {
  const messages = [
    {
      role: "user",
      content: [
        {
          type: "text",
          text: "Describe this photo for a kids marketplace in 40 words max: item type, visible brand/text/size, color, condition (new with tag or used), estimated child age, boy/girl/unisex.",
        },
        {
          type: "image_url",
          image_url: {
            url: `data:image/jpeg;base64,${imageBase64}`,
          },
        },
      ],
    },
  ];

  let lastError: AiPipelineError | null = null;

  for (const model of CF_VISION_MODELS) {
    const body = {
      model,
      messages,
      max_tokens: 140,
      temperature: 0.2,
    };

    try {
      return await callCloudflareOpenAiChat(accountId, apiToken, body, 22000);
    } catch (err) {
      const pipelineErr =
        err instanceof AiPipelineError
          ? err
          : new AiPipelineError("CF_VISION", "Cloudflare Vision call failed");

      // Stop immediately on invalid token / quota limit
      if (pipelineErr.code === "CF_401" || pipelineErr.code === "CF_429") {
        throw pipelineErr;
      }

      // Meta Llama 3.2 Vision may require a one-time license agreement
      if (
        model.includes("llama-3.2") &&
        (pipelineErr.status === 403 ||
          pipelineErr.message.toLowerCase().includes("agree") ||
          pipelineErr.message.includes("5016"))
      ) {
        try {
          await acceptLlamaLicenseOnce(accountId, apiToken, model);
          return await callCloudflareOpenAiChat(accountId, apiToken, body, 22000);
        } catch (retryErr) {
          const retryPipelineErr =
            retryErr instanceof AiPipelineError
              ? retryErr
              : new AiPipelineError("CF_VISION", "Cloudflare Vision retry failed");
          console.warn(`[AI] Vision model ${model} failed after agree:`, retryPipelineErr.code, retryPipelineErr.message);
          lastError = retryPipelineErr;
          continue;
        }
      }

      // Stop on generic 403 (missing Workers AI permission) for non-Llama-3.2 models
      if (pipelineErr.code === "CF_403") {
        throw pipelineErr;
      }

      console.warn(`[AI] Vision model ${model} failed:`, pipelineErr.code, pipelineErr.message);
      lastError = pipelineErr;
    }
  }

  throw (
    lastError ??
    new AiPipelineError("CF_VISION", "All Cloudflare Vision models failed")
  );
}

async function generateJsonWithDeepSeekChat(
  visionSummary: string,
  listingType: ListingType,
  apiKey: string
): Promise<string> {
  let res: Response;
  try {
    res = await fetch("https://api.deepseek.com/chat/completions", {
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
        max_tokens: 300,
        temperature: 0.3,
      }),
      signal: AbortSignal.timeout(20000),
    });
  } catch (err) {
    if (isTimeoutError(err)) {
      throw new AiPipelineError("TIMEOUT", "DeepSeek chat request timed out");
    }
    throw new AiPipelineError("DS_NETWORK", "DeepSeek chat network error");
  }

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new AiPipelineError(
      `DS_${res.status}`,
      `DeepSeek chat error (${res.status}): ${errText.slice(0, 180)}`,
      res.status
    );
  }

  const json = (await res.json()) as unknown;
  const content = extractChatText(json);
  if (!content) {
    throw new AiPipelineError("DS_EMPTY", "DeepSeek returned empty content");
  }
  return content;
}

async function generateJsonWithCloudflareText(
  visionSummary: string,
  listingType: ListingType,
  accountId: string,
  apiToken: string
): Promise<string> {
  const messages = [
    { role: "system", content: SYSTEM_PROMPT },
    {
      role: "user",
      content: `Тип: ${listingType}. Описание фото: ${visionSummary}`,
    },
  ];

  let lastError: AiPipelineError | null = null;

  for (const model of CF_TEXT_MODELS) {
    try {
      return await callCloudflareOpenAiChat(
        accountId,
        apiToken,
        {
          model,
          messages,
          max_tokens: 300,
          temperature: 0.3,
        },
        20000
      );
    } catch (err) {
      const pipelineErr =
        err instanceof AiPipelineError
          ? err
          : new AiPipelineError("CF_TEXT", "Cloudflare text call failed");

      if (
        pipelineErr.code === "CF_401" ||
        pipelineErr.code === "CF_403" ||
        pipelineErr.code === "CF_429"
      ) {
        throw pipelineErr;
      }

      console.warn(`[AI] Text model ${model} failed:`, pipelineErr.code, pipelineErr.message);
      lastError = pipelineErr;
    }
  }

  throw (
    lastError ??
    new AiPipelineError("CF_TEXT", "All Cloudflare text models failed")
  );
}

async function analyzeDirectlyWithDeepSeekFlash(
  imageBase64: string,
  listingType: ListingType,
  apiKey: string
): Promise<string> {
  let res: Response;
  try {
    res = await fetch("https://api.deepseek.com/chat/completions", {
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
        max_tokens: 300,
        temperature: 0.3,
      }),
      signal: AbortSignal.timeout(25000),
    });
  } catch (err) {
    if (isTimeoutError(err)) {
      throw new AiPipelineError("TIMEOUT", "DeepSeek flash request timed out");
    }
    throw new AiPipelineError("DS_NETWORK", "DeepSeek flash network error");
  }

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new AiPipelineError(
      `DS_${res.status}`,
      `DeepSeek flash error (${res.status}): ${errText.slice(0, 180)}`,
      res.status
    );
  }

  const json = (await res.json()) as unknown;
  const content = extractChatText(json);
  if (!content) {
    throw new AiPipelineError("DS_EMPTY", "DeepSeek flash returned empty content");
  }
  return content;
}

export async function runListingAutofill(params: {
  imageBase64: string;
  listingType: ListingType;
}): Promise<AiAutofillResult> {
  const cfAccountId = process.env.CLOUDFLARE_ACCOUNT_ID?.trim() || "";
  const cfApiToken = process.env.CLOUDFLARE_API_TOKEN?.trim() || "";
  const deepseekApiKey = process.env.DEEPSEEK_API_KEY?.trim() || "";

  // Preferred Variant 1: Free Cloudflare Vision -> text -> DeepSeek Chat (with automatic CF Text fallback)
  if (cfAccountId && cfApiToken) {
    const visionSummary = await describeImageWithCloudflareVision(
      params.imageBase64,
      cfAccountId,
      cfApiToken
    );

    if (deepseekApiKey) {
      try {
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
      } catch (err) {
        console.warn("[AI] DeepSeek chat failed, falling back to Cloudflare text:", err);
        const raw = await generateJsonWithCloudflareText(
          visionSummary,
          params.listingType,
          cfAccountId,
          cfApiToken
        );
        return {
          suggestion: normalizeSuggestion(raw, params.listingType),
          provider: "cf-vision+cf-text-fallback",
          visionSummary,
        };
      }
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
