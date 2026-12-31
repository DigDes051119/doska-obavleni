import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { badRequest, ok, serverError } from "@/lib/api/response";
import { ADMIN_DB_SECRET } from "@/lib/admin";
import { buildFunnelMessage } from "@/lib/funnel/senders";
import { isWebPushConfigured, sendWebPushNotification } from "@/lib/funnel/webpush";
import {
  checkRateLimit,
  getClientIp,
  isAllowedPushEndpoint,
  rateLimitResponse,
} from "@/lib/security";

export const dynamic = "force-dynamic";

export async function GET() {
  return ok({
    publicKey: process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY || null,
  });
}

const schema = z.object({
  endpoint: z
    .string()
    .url()
    .max(1000)
    .refine(isAllowedPushEndpoint, "Недопустимый Push-сервер"),
  keys: z.object({
    p256dh: z.string().min(20).max(300),
    auth: z.string().min(10).max(200),
  }),
  segment: z.enum(["parent", "business"]).optional().default("parent"),
  isStandalone: z.boolean().optional().default(false),
});

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const rl = checkRateLimit(`push_sub:${ip}`, 10, 60 * 1000);
  if (!rl.allowed) {
    return rateLimitResponse(rl.retryAfterSec);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return badRequest("Некорректный JSON");
  }

  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return badRequest("Некорректные данные подписки", parsed.error.flatten());
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { endpoint, keys, segment, isStandalone } = parsed.data;
  const userAgent = request.headers.get("user-agent") ?? "";

  const { data, error } = await supabase.rpc("push_upsert_subscription", {
    p_endpoint: endpoint,
    p_p256dh: keys.p256dh,
    p_auth: keys.auth,
    p_segment: segment,
    p_is_standalone: isStandalone,
    p_user_agent: userAgent,
    p_user_id: user?.id ?? null,
  });

  if (error) {
    console.error("[POST /api/push/subscribe]", error);
    return serverError("Не удалось сохранить подписку на уведомления");
  }

  // Send immediate welcome push
  let welcomeSent = false;
  if (isWebPushConfigured()) {
    const msg = buildFunnelMessage("welcome", segment);
    const pushRes = await sendWebPushNotification(
      { endpoint, p256dh: keys.p256dh, auth: keys.auth },
      {
        title: msg.pushTitle,
        body: msg.pushBody,
        url: msg.url,
        tag: "kido-welcome",
      }
    );
    welcomeSent = pushRes.ok;

    if (pushRes.expired) {
      await supabase.rpc("admin_deactivate_push", {
        p_secret: ADMIN_DB_SECRET,
        p_endpoint: endpoint,
      });
    } else {
      await supabase.rpc("admin_record_funnel_event", {
        p_secret: ADMIN_DB_SECRET,
        p_subscriber_id: null,
        p_channel: "push",
        p_event_type: "welcome",
        p_status: pushRes.ok ? "sent" : "failed",
        p_detail: pushRes.ok ? (isStandalone ? "PWA standalone" : "browser") : (pushRes.error ?? ""),
        p_mark_column: null,
      });
    }
  }

  return ok({ subscription: data, welcomeSent });
}
