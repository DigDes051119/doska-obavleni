import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { badRequest, ok, serverError } from "@/lib/api/response";
import { ADMIN_DB_SECRET } from "@/lib/admin";
import {
  buildFunnelMessage,
  isResendConfigured,
  sendResendEmail,
} from "@/lib/funnel/senders";
import { checkRateLimit, getClientIp, rateLimitResponse } from "@/lib/security";

export const dynamic = "force-dynamic";

const schema = z.object({
  email: z.string().email("Укажите корректный email").max(200),
  segment: z.enum(["parent", "business"]).optional().default("parent"),
  source: z.string().max(64).optional().default("popup"),
});

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const rl = checkRateLimit(`funnel_sub:${ip}`, 8, 60 * 1000);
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
    return badRequest("Проверьте адрес email", parsed.error.flatten());
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { email, segment, source } = parsed.data;

  const { data, error } = await supabase.rpc("funnel_subscribe", {
    p_secret: ADMIN_DB_SECRET,
    p_email: email,
    p_segment: segment,
    p_source: source,
    p_user_id: user?.id ?? null,
  });

  if (error || !data) {
    console.error("[POST /api/funnel/subscribe]", error);
    return serverError("Не удалось оформить подписку");
  }

  const sub = data as {
    id: string;
    email: string;
    segment: "parent" | "business";
    unsubscribe_token: string;
    welcome_sent_at: string | null;
    is_new: boolean;
  };

  let welcomeSent = false;
  if (!sub.welcome_sent_at && isResendConfigured()) {
    const msg = buildFunnelMessage("welcome", sub.segment, {
      unsubscribeToken: sub.unsubscribe_token,
    });
    const res = await sendResendEmail({
      to: sub.email,
      subject: msg.subject,
      html: msg.html,
    });
    welcomeSent = res.ok;

    await supabase.rpc("admin_record_funnel_event", {
      p_secret: ADMIN_DB_SECRET,
      p_subscriber_id: sub.id,
      p_channel: "email",
      p_event_type: "welcome",
      p_status: res.ok ? "sent" : "failed",
      p_detail: res.ok ? sub.email : (res.error ?? ""),
      p_mark_column: res.ok ? "welcome_sent_at" : null,
    });
  }

  return ok({
    subscribed: true,
    segment: sub.segment,
    welcomeSent,
  });
}
