import { createClient } from "@/lib/supabase/server";
import { ADMIN_DB_SECRET } from "@/lib/admin";
import { ok } from "@/lib/api/response";
import { SITE_URL } from "@/lib/seo";
import { sendTelegramMessage } from "@/lib/funnel/senders";
import {
  checkRateLimit,
  escapeHtml,
  getClientIp,
  rateLimitResponse,
  timingSafeEqualString,
} from "@/lib/security";

export const dynamic = "force-dynamic";

interface TelegramUpdate {
  message?: {
    chat?: { id?: number; username?: string };
    text?: string;
  };
  callback_query?: {
    id?: string;
    data?: string;
    message?: { chat?: { id?: number; username?: string } };
  };
}

async function getLiveAirSummary(): Promise<string> {
  try {
    const res = await fetch(`${SITE_URL}/api/air-quality`, {
      cache: "no-store",
      signal: AbortSignal.timeout(7000),
    });
    if (!res.ok) throw new Error("fetch failed");
    const json = (await res.json()) as {
      stations?: Array<{ name: string; aqi: number }>;
    };
    const stations = json.stations ?? [];
    if (stations.length === 0) throw new Error("empty");
    const sorted = [...stations].sort((a, b) => a.aqi - b.aqi);
    const cleanest = sorted[0];
    const worst = sorted[sorted.length - 1];
    return [
      "<b>Живая карта воздуха Бишкека</b>",
      `Чище всего: ${escapeHtml(cleanest.name)} — <b>AQI ${cleanest.aqi}</b>`,
      `Грязнее всего: ${escapeHtml(worst.name)} — <b>AQI ${worst.aqi}</b>`,
      `Всего точек: ${stations.length}`,
      `\n<a href="${SITE_URL}/map">Открыть карту на сайте</a>`,
    ].join("\n");
  } catch {
    return `Актуальную карту чистого воздуха Бишкека смотрите здесь: <a href="${SITE_URL}/map">${SITE_URL}/map</a>`;
  }
}

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const rl = checkRateLimit(`tg_wh:${ip}`, 60, 60 * 1000);
  if (!rl.allowed) {
    return rateLimitResponse(rl.retryAfterSec);
  }

  const webhookSecret = process.env.TELEGRAM_WEBHOOK_SECRET ?? "";
  if (webhookSecret) {
    const providedSecret =
      request.headers.get("x-telegram-bot-api-secret-token") ?? "";
    if (!timingSafeEqualString(providedSecret, webhookSecret)) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { "Content-Type": "application/json" },
      });
    }
  }

  let update: TelegramUpdate;
  try {
    update = (await request.json()) as TelegramUpdate;
  } catch {
    return ok({ ok: true });
  }

  const chatId = update.message?.chat?.id ?? update.callback_query?.message?.chat?.id;
  if (!chatId) {
    return ok({ ok: true });
  }

  const username =
    update.message?.chat?.username ?? update.callback_query?.message?.chat?.username ?? "";
  const rawText = (update.message?.text ?? "").trim();
  const callbackData = update.callback_query?.data ?? "";

  const supabase = await createClient();

  // Answer callback query quickly if present
  if (update.callback_query?.id && process.env.TELEGRAM_BOT_TOKEN) {
    await fetch(
      `https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN}/answerCallbackQuery`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ callback_query_id: update.callback_query.id }),
      }
    ).catch(() => {});
  }

  if (rawText.startsWith("/stop")) {
    await supabase.rpc("funnel_upsert_telegram", {
      p_secret: ADMIN_DB_SECRET,
      p_chat_id: chatId,
      p_username: username,
      p_segment: "parent",
      p_status: "unsubscribed",
    });
    await sendTelegramMessage({
      chatId,
      text: "Вы отписались от уведомлений Kido Desk. Чтобы вернуться — отправьте /start.",
    });
    return ok({ ok: true });
  }

  if (rawText.startsWith("/air") || callbackData === "cmd_air") {
    const text = await getLiveAirSummary();
    await sendTelegramMessage({ chatId, text });
    return ok({ ok: true });
  }

  if (rawText.startsWith("/free") || callbackData === "cmd_free") {
    const { data: items } = await supabase
      .from("listings")
      .select("id, title, price, location")
      .eq("status", "active")
      .eq("type", "ad")
      .order("created_at", { ascending: false })
      .limit(5);

    const lines =
      items && items.length > 0
        ? items.map(
            (i: { id: string; title: string; price: number | null; location: string | null }) =>
              `• <a href="${SITE_URL}/listings/${encodeURIComponent(i.id)}">${escapeHtml(i.title)}</a> — ${
                i.price && i.price > 0 ? `${i.price} сом` : "Даром"
              }${i.location ? ` (${escapeHtml(i.location)})` : ""}`
          )
        : ["Свежие объявления смотрите на доске Kido Desk."];

    await sendTelegramMessage({
      chatId,
      text: `<b>Свежие детские товары в Бишкеке</b>\n${lines.join("\n")}\n\n<a href="${SITE_URL}">Открыть все объявления</a>`,
    });
    return ok({ ok: true });
  }

  if (callbackData === "seg_business" || rawText.includes("business")) {
    await supabase.rpc("funnel_upsert_telegram", {
      p_secret: ADMIN_DB_SECRET,
      p_chat_id: chatId,
      p_username: username,
      p_segment: "business",
      p_status: "active",
    });
    await sendTelegramMessage({
      chatId,
      text: `<b>Отлично! Вы в канале для магазинов и специалистов.</b>\nБудем присылать советы по продвижению и спросу в Бишкеке.\n\n<a href="${SITE_URL}/my-listings/new">Добавить карточку</a> · <a href="${SITE_URL}/tariffs">Тарифы Pro / Max</a>`,
    });
    return ok({ ok: true });
  }

  if (callbackData === "seg_parent" || rawText.startsWith("/start")) {
    await supabase.rpc("funnel_upsert_telegram", {
      p_secret: ADMIN_DB_SECRET,
      p_chat_id: chatId,
      p_username: username,
      p_segment: "parent",
      p_status: "active",
    });
    await sendTelegramMessage({
      chatId,
      text: "<b>Добро пожаловать в Kido Desk!</b>\nВсё для родителей Бишкека: детские вещи, услуги, парки и живая карта воздуха.\n\nВыберите, что вас интересует:",
      replyMarkup: {
        inline_keyboard: [
          [
            { text: "Воздух сейчас", callback_data: "cmd_air" },
            { text: "Свежие находки", callback_data: "cmd_free" },
          ],
          [
            { text: "Я родитель", callback_data: "seg_parent" },
            { text: "Я магазин / спец.", callback_data: "seg_business" },
          ],
        ],
      },
    });
    return ok({ ok: true });
  }

  return ok({ ok: true });
}
