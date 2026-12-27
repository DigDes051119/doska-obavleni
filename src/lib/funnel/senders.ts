import { SITE_URL } from "@/lib/seo";

export type FunnelSegment = "parent" | "business";
export type FunnelEventType =
  | "welcome"
  | "nudge_2h"
  | "nudge_24h"
  | "weekly_digest"
  | "views_upsell";

export interface SendResult {
  ok: boolean;
  skipped?: boolean;
  error?: string;
}

export function isResendConfigured(): boolean {
  return Boolean(process.env.RESEND_API_KEY);
}

export function isTelegramConfigured(): boolean {
  return Boolean(process.env.TELEGRAM_BOT_TOKEN);
}

export async function sendResendEmail(params: {
  to: string;
  subject: string;
  html: string;
}): Promise<SendResult> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    return { ok: false, skipped: true, error: "RESEND_API_KEY missing" };
  }
  const from = process.env.RESEND_FROM_EMAIL || "Kido Desk <onboarding@resend.dev>";

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [params.to],
        subject: params.subject,
        html: params.html,
      }),
      signal: AbortSignal.timeout(10000),
    });
    if (!res.ok) {
      const txt = await res.text().catch(() => "");
      return { ok: false, error: txt || `HTTP ${res.status}` };
    }
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Email error" };
  }
}

export async function sendTelegramMessage(params: {
  chatId: number | string;
  text: string;
  replyMarkup?: Record<string, unknown>;
}): Promise<SendResult> {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) {
    return { ok: false, skipped: true, error: "TELEGRAM_BOT_TOKEN missing" };
  }

  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: params.chatId,
        text: params.text,
        parse_mode: "HTML",
        disable_web_page_preview: true,
        reply_markup: params.replyMarkup,
      }),
      signal: AbortSignal.timeout(10000),
    });
    if (!res.ok) {
      const txt = await res.text().catch(() => "");
      return { ok: false, error: txt || `HTTP ${res.status}` };
    }
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Telegram error" };
  }
}

function wrapEmailHtml(title: string, bodyHtml: string, ctaLabel: string, ctaUrl: string, unsubscribeToken?: string) {
  const unsubUrl = unsubscribeToken
    ? `${SITE_URL}/api/funnel/unsubscribe?token=${encodeURIComponent(unsubscribeToken)}`
    : null;

  return `<!DOCTYPE html>
<html lang="ru">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:24px;background:#e9f0fb;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#323232;">
  <div style="max-width:480px;margin:0 auto;background:#ffffff;border-radius:24px;padding:28px;box-shadow:0 4px 20px rgba(0,30,80,0.06);">
    <div style="font-size:13px;font-weight:700;color:#007de4;letter-spacing:0.04em;margin-bottom:12px;">KIDO DESK · БИШКЕК</div>
    <h1 style="margin:0 0 12px;font-size:20px;line-height:1.3;color:#323232;">${title}</h1>
    <div style="font-size:14px;line-height:1.6;color:#4a5568;margin-bottom:20px;">${bodyHtml}</div>
    <a href="${ctaUrl}" style="display:inline-block;background:#007de4;color:#ffffff;text-decoration:none;font-size:14px;font-weight:600;padding:12px 22px;border-radius:999px;">${ctaLabel}</a>
    <hr style="border:none;border-top:1px solid #f0f4fa;margin:24px 0 14px;" />
    <div style="font-size:11px;color:#8a94a6;line-height:1.5;">
      Всё для родителей Бишкека в одном месте — детские товары, услуги и карта чистого воздуха.
      ${unsubUrl ? `<br/><a href="${unsubUrl}" style="color:#8a94a6;">Отписаться от рассылки</a>` : ""}
    </div>
  </div>
</body>
</html>`;
}

export function buildFunnelMessage(
  eventType: FunnelEventType,
  segment: FunnelSegment,
  opts?: { unsubscribeToken?: string; maxViews?: number }
): {
  subject: string;
  html: string;
  telegramText: string;
  pushTitle: string;
  pushBody: string;
  url: string;
} {
  const isBiz = segment === "business";
  const maxViews = opts?.maxViews ?? 0;

  let subject = "";
  let body = "";
  let ctaLabel = "Открыть Kido Desk";
  let url = SITE_URL;
  let telegramText = "";
  let pushTitle = "Kido Desk";
  let pushBody = "";

  if (eventType === "welcome") {
    if (isBiz) {
      subject = "Добро пожаловать в Kido Desk для магазинов и специалистов";
      body = "Рады видеть вас! Разместите свои детские товары или услуги на площадке, куда мамы и папы Бишкека заходят каждый день.";
      ctaLabel = "Добавить первую карточку";
      url = `${SITE_URL}/my-listings/new`;
      telegramText = "<b>Добро пожаловать в Kido Desk!</b>\nРазместите детские товары или услуги — родители Бишкека уже ищут вас.";
      pushTitle = "Добро пожаловать в Kido Desk!";
      pushBody = "Добавьте первую карточку и получайте обращения от родителей Бишкека.";
    } else {
      subject = "Добро пожаловать в Kido Desk — воздух и находки Бишкека";
      body = "Теперь вы будете первыми узнавать, где в Бишкеке чище воздух для прогулки с ребёнком и какие вещи появляются в разделе «Отдам даром».";
      ctaLabel = "Открыть карту воздуха";
      url = `${SITE_URL}/map`;
      telegramText = "<b>Добро пожаловать в Kido Desk!</b>\nПроверяйте карту воздуха перед прогулкой и ловите свежие детские находки Бишкека.";
      pushTitle = "Уведомления Kido Desk включены!";
      pushBody = "Будем сообщать о чистом воздухе и новых детских находках в Бишкеке.";
    }
  } else if (eventType === "nudge_2h") {
    subject = "Остался 1 шаг до публикации на Kido Desk";
    body = "Вы уже заглянули на Kido Desk — осталось только загрузить фото и выложить первую вещь или услугу. Это занимает меньше минуты.";
    ctaLabel = "Опубликовать бесплатно";
    url = `${SITE_URL}/my-listings/new`;
    telegramText = "<b>Остался 1 шаг!</b>\nВыложите первую детскую вещь или услугу на Kido Desk — это занимает меньше минуты.";
    pushTitle = "Есть вещи, из которых ребёнок вырос?";
    pushBody = "Выложите объявление на Kido Desk за 30 секунд — бесплатно.";
  } else if (eventType === "nudge_24h") {
    subject = "Что чаще всего ищут родители Бишкека прямо сейчас";
    body = "Самые популярные запросы на Kido Desk — коляски, детская одежда по сезону, подгузники и детский массаж. Выложите объявление бесплатно, пока есть спрос.";
    ctaLabel = "Выложить объявление";
    url = `${SITE_URL}/my-listings/new`;
    telegramText = "<b>Сейчас ищут в Бишкеке:</b>\nКоляски, сезонная одежда, подгузники и детский массаж. Выложите объявление бесплатно!";
    pushTitle = "В Бишкеке сейчас ищут коляски и одежду";
    pushBody = "Добавьте свою карточку на Kido Desk, пока спрос высокий.";
  } else if (eventType === "weekly_digest") {
    if (isBiz) {
      subject = "Дайджест недели для магазинов и специалистов Бишкека";
      body = "Проверьте статистику просмотров ваших карточек, обновите актуальные цены и наличие — свежие карточки чаще открывают родители.";
      ctaLabel = "Мои объявления";
      url = `${SITE_URL}/my-listings`;
      telegramText = "<b>Дайджест Kido Desk для бизнеса</b>\nПроверьте просмотры и обновите наличие — свежие карточки получают больше кликов.";
      pushTitle = "Дайджест недели для бизнеса";
      pushBody = "Обновите наличие и цены — это повышает переходы от родителей.";
    } else {
      subject = "Лучшие находки и карта воздуха Бишкека на этой неделе";
      body = "Загляните в Kido Desk: посмотрите актуальную чистоту воздуха по районам Бишкека и свежие объявления от мам и детских магазинов.";
      ctaLabel = "Посмотреть карту и доску";
      url = `${SITE_URL}/map`;
      telegramText = "<b>Дайджест Kido Desk</b>\nПроверьте живую карту воздуха Бишкека и свежие детские находки недели.";
      pushTitle = "Свежие находки и воздух в Бишкеке";
      pushBody = "Откройте Kido Desk, чтобы проверить парки и новые объявления.";
    }
  } else {
    subject = `Вашу карточку уже посмотрели ${maxViews} раз`;
    body = `Отличный результат! Ваши объявления на Kido Desk набрали ${maxViews} просмотров. На тарифе Pro можно добавить ссылку на Instagram и выделиться среди других карточек.`;
    ctaLabel = "Посмотреть тариф Pro";
    url = `${SITE_URL}/tariffs`;
    telegramText = `<b>Вашу карточку посмотрели ${maxViews} раз!</b>\nПодключите Pro, чтобы добавить Instagram и получать больше клиентов.`;
    pushTitle = `У вас уже ${maxViews} просмотров!`;
    pushBody = "Посмотрите тариф Pro, чтобы добавить Instagram и получать больше заявок.";
  }

  return {
    subject,
    html: wrapEmailHtml(subject, body, ctaLabel, url, opts?.unsubscribeToken),
    telegramText,
    pushTitle,
    pushBody,
    url,
  };
}
