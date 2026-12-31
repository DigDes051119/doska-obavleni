import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import {
  ADMIN_DB_SECRET,
  isAdminEmail,
  verifyAdminSessionCookie,
} from "@/lib/admin";
import { badRequest, ok, serverError, unauthorized } from "@/lib/api/response";
import {
  buildFunnelMessage,
  isResendConfigured,
  isTelegramConfigured,
  sendResendEmail,
  sendTelegramMessage,
  type FunnelEventType,
  type FunnelSegment,
} from "@/lib/funnel/senders";
import {
  isWebPushConfigured,
  sendWebPushNotification,
} from "@/lib/funnel/webpush";
import { SITE_URL } from "@/lib/seo";
import { timingSafeEqualString } from "@/lib/security";

export const dynamic = "force-dynamic";

interface SubscriberTarget {
  id: string;
  user_id: string | null;
  email: string | null;
  telegram_chat_id: number | null;
  segment: FunnelSegment;
  status: string;
  welcome_sent_at: string | null;
  nudge_2h_sent_at: string | null;
  nudge_24h_sent_at: string | null;
  last_digest_sent_at: string | null;
  last_reengage_sent_at: string | null;
  unsubscribe_token: string;
  created_at: string;
  plan: string;
  listings_count: number;
  max_listing_views: number;
}

interface PushSubTarget {
  id: string;
  endpoint: string;
  p256dh: string;
  auth: string;
  user_id: string | null;
  subscriber_id: string | null;
  segment: FunnelSegment;
  is_standalone: boolean;
}

async function authorize(request: Request): Promise<boolean> {
  const cronSecret = process.env.CRON_SECRET || ADMIN_DB_SECRET;
  const headerSecret =
    request.headers.get("x-cron-secret") ||
    request.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ||
    "";
  if (cronSecret && headerSecret && timingSafeEqualString(headerSecret, cronSecret)) {
    return true;
  }

  if (await verifyAdminSessionCookie()) return true;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return Boolean(user && isAdminEmail(user.email));
}

async function executeRun(params: {
  mode: "triggers" | "digest" | "push_broadcast";
  title?: string;
  body?: string;
  url?: string;
  segment?: "all" | FunnelSegment;
}) {
  const supabase = await createClient();

  const { data: targetsRaw, error } = await supabase.rpc("admin_get_funnel_targets", {
    p_secret: ADMIN_DB_SECRET,
  });

  if (error || !targetsRaw) {
    console.error("[/api/funnel/run] targets error:", error);
    return serverError("Не удалось загрузить базу воронки");
  }

  const { subscribers = [], pushSubscriptions = [] } = targetsRaw as {
    subscribers: SubscriberTarget[];
    pushSubscriptions: PushSubTarget[];
  };

  if (params.mode === "push_broadcast") {
    if (!isWebPushConfigured()) {
      return badRequest("Web Push (VAPID-ключи) не настроены на сервере");
    }
    const title = params.title?.trim() || "Kido Desk";
    const body = params.body?.trim();
    if (!body) {
      return badRequest("Введите текст уведомления");
    }
    const rawUrl = params.url?.trim() || "";
    const url =
      rawUrl.startsWith("https://") ||
      (rawUrl.startsWith("/") && !rawUrl.startsWith("//"))
        ? rawUrl
        : SITE_URL;
    const segFilter = params.segment || "all";

    const filtered =
      segFilter === "all"
        ? pushSubscriptions
        : pushSubscriptions.filter((p) => p.segment === segFilter);

    let sent = 0;
    let failed = 0;
    let deactivated = 0;

    for (const sub of filtered) {
      const res = await sendWebPushNotification(
        { endpoint: sub.endpoint, p256dh: sub.p256dh, auth: sub.auth },
        { title, body, url, tag: "kido-broadcast" }
      );
      if (res.ok) {
        sent++;
      } else {
        failed++;
        if (res.expired) {
          deactivated++;
          await supabase.rpc("admin_deactivate_push", {
            p_secret: ADMIN_DB_SECRET,
            p_endpoint: sub.endpoint,
          });
        }
      }
    }

    await supabase.rpc("admin_record_funnel_event", {
      p_secret: ADMIN_DB_SECRET,
      p_subscriber_id: null,
      p_channel: "push",
      p_event_type: "broadcast",
      p_status: sent > 0 || filtered.length === 0 ? "sent" : "failed",
      p_detail: `${title} (${sent}/${filtered.length}, seg=${segFilter})`,
      p_mark_column: null,
    });

    return ok({
      mode: params.mode,
      targeted: filtered.length,
      sent,
      failed,
      deactivated,
    });
  }

  // Mark dormant (>90 days inactive) before sending triggers/digest
  const { data: dormantCount } = await supabase.rpc("admin_mark_dormant", {
    p_secret: ADMIN_DB_SECRET,
  });

  const now = Date.now();
  const HOUR = 60 * 60 * 1000;
  const DAY = 24 * HOUR;
  const canEmail = isResendConfigured();
  const canTg = isTelegramConfigured();
  const canPush = isWebPushConfigured();

  let emailSent = 0;
  let telegramSent = 0;
  let pushSent = 0;
  let errorsCount = 0;

  async function dispatch(
    sub: SubscriberTarget,
    eventType: FunnelEventType,
    markColumn: string
  ) {
    const msg = buildFunnelMessage(eventType, sub.segment, {
      unsubscribeToken: sub.unsubscribe_token,
      maxViews: sub.max_listing_views,
    });
    let deliveredAny = false;

    if (sub.email && canEmail) {
      const r = await sendResendEmail({
        to: sub.email,
        subject: msg.subject,
        html: msg.html,
      });
      if (r.ok) {
        emailSent++;
        deliveredAny = true;
      } else if (!r.skipped) {
        errorsCount++;
      }
      await supabase.rpc("admin_record_funnel_event", {
        p_secret: ADMIN_DB_SECRET,
        p_subscriber_id: sub.id,
        p_channel: "email",
        p_event_type: eventType,
        p_status: r.ok ? "sent" : "failed",
        p_detail: r.ok ? sub.email : (r.error ?? ""),
        p_mark_column: r.ok ? markColumn : null,
      });
    }

    if (sub.telegram_chat_id && canTg) {
      const r = await sendTelegramMessage({
        chatId: sub.telegram_chat_id,
        text: msg.telegramText,
      });
      if (r.ok) {
        telegramSent++;
        deliveredAny = true;
      } else if (!r.skipped) {
        errorsCount++;
      }
      await supabase.rpc("admin_record_funnel_event", {
        p_secret: ADMIN_DB_SECRET,
        p_subscriber_id: sub.id,
        p_channel: "telegram",
        p_event_type: eventType,
        p_status: r.ok ? "sent" : "failed",
        p_detail: r.ok ? String(sub.telegram_chat_id) : (r.error ?? ""),
        p_mark_column: r.ok ? markColumn : null,
      });
    }

    if (canPush) {
      const matchingPush = pushSubscriptions.filter(
        (ps) => ps.subscriber_id === sub.id || (sub.user_id && ps.user_id === sub.user_id)
      );
      for (const ps of matchingPush) {
        const r = await sendWebPushNotification(
          { endpoint: ps.endpoint, p256dh: ps.p256dh, auth: ps.auth },
          {
            title: msg.pushTitle,
            body: msg.pushBody,
            url: msg.url,
            tag: `kido-${eventType}`,
          }
        );
        if (r.ok) {
          pushSent++;
          deliveredAny = true;
          await supabase.rpc("admin_record_funnel_event", {
            p_secret: ADMIN_DB_SECRET,
            p_subscriber_id: sub.id,
            p_channel: "push",
            p_event_type: eventType,
            p_status: "sent",
            p_detail: ps.is_standalone ? "PWA standalone" : "browser",
            p_mark_column: markColumn,
          });
        } else {
          if (r.expired) {
            await supabase.rpc("admin_deactivate_push", {
              p_secret: ADMIN_DB_SECRET,
              p_endpoint: ps.endpoint,
            });
          } else {
            errorsCount++;
          }
        }
      }
    }

    return deliveredAny;
  }

  for (const sub of subscribers) {
    const ageMs = now - Date.parse(sub.created_at);

    if (params.mode === "digest") {
      const lastDigestMs = sub.last_digest_sent_at
        ? now - Date.parse(sub.last_digest_sent_at)
        : Infinity;
      if (lastDigestMs >= 6 * DAY) {
        await dispatch(sub, "weekly_digest", "last_digest_sent_at");
      }
      continue;
    }

    // Automatic trigger pipeline
    if (!sub.welcome_sent_at) {
      await dispatch(sub, "welcome", "welcome_sent_at");
      continue;
    }

    if (sub.listings_count === 0 && !sub.nudge_2h_sent_at && ageMs >= 2 * HOUR) {
      await dispatch(sub, "nudge_2h", "nudge_2h_sent_at");
      continue;
    }

    if (sub.listings_count === 0 && !sub.nudge_24h_sent_at && ageMs >= 24 * HOUR) {
      await dispatch(sub, "nudge_24h", "nudge_24h_sent_at");
      continue;
    }

    if (
      sub.plan === "free" &&
      sub.max_listing_views >= 25 &&
      (!sub.last_reengage_sent_at || now - Date.parse(sub.last_reengage_sent_at) >= 14 * DAY)
    ) {
      await dispatch(sub, "views_upsell", "last_reengage_sent_at");
    }
  }

  // For digest mode, also send one push per standalone/browser subscription not linked to a subscriber
  if (params.mode === "digest" && canPush) {
    const orphans = pushSubscriptions.filter((ps) => !ps.subscriber_id);
    for (const ps of orphans) {
      const msg = buildFunnelMessage("weekly_digest", ps.segment);
      const r = await sendWebPushNotification(
        { endpoint: ps.endpoint, p256dh: ps.p256dh, auth: ps.auth },
        { title: msg.pushTitle, body: msg.pushBody, url: msg.url, tag: "kido-digest" }
      );
      if (r.ok) {
        pushSent++;
      } else if (r.expired) {
        await supabase.rpc("admin_deactivate_push", {
          p_secret: ADMIN_DB_SECRET,
          p_endpoint: ps.endpoint,
        });
      }
    }
  }

  return ok({
    mode: params.mode,
    dormantMarked: Number(dormantCount ?? 0),
    emailSent,
    telegramSent,
    pushSent,
    errorsCount,
    channelsConfigured: { email: canEmail, telegram: canTg, push: canPush },
  });
}

export async function GET(request: Request) {
  if (!(await authorize(request))) {
    return unauthorized();
  }
  const { searchParams } = new URL(request.url);
  const modeParam = searchParams.get("mode");
  const mode = modeParam === "digest" ? "digest" : "triggers";
  return executeRun({ mode });
}

export async function POST(request: Request) {
  if (!(await authorize(request))) {
    return NextResponse.json({ error: "Доступ запрещён" }, { status: 403 });
  }

  let body: Record<string, unknown> = {};
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    body = {};
  }

  const modeRaw = body.mode;
  const mode =
    modeRaw === "digest" || modeRaw === "push_broadcast" ? modeRaw : "triggers";

  return executeRun({
    mode,
    title: typeof body.title === "string" ? body.title : undefined,
    body: typeof body.body === "string" ? body.body : undefined,
    url: typeof body.url === "string" ? body.url : undefined,
    segment:
      body.segment === "parent" || body.segment === "business"
        ? body.segment
        : "all",
  });
}
