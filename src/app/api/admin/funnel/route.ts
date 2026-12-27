import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import {
  ADMIN_DB_SECRET,
  isAdminEmail,
  verifyAdminSessionCookie,
} from "@/lib/admin";
import { ok, serverError, unauthorized } from "@/lib/api/response";
import { isWebPushConfigured } from "@/lib/funnel/webpush";
import { isResendConfigured, isTelegramConfigured } from "@/lib/funnel/senders";

export const dynamic = "force-dynamic";

export async function GET() {
  const hasCookie = await verifyAdminSessionCookie();
  const supabase = await createClient();

  if (!hasCookie) {
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) return unauthorized();
    if (!isAdminEmail(user.email)) {
      return NextResponse.json(
        { error: "Доступ запрещён (только для администратора)" },
        { status: 403 }
      );
    }
  }

  const { data, error } = await supabase.rpc("admin_get_funnel_overview", {
    p_secret: ADMIN_DB_SECRET,
  });

  if (error || !data) {
    console.error("[GET /api/admin/funnel]", error);
    return serverError("Не удалось загрузить данные воронки");
  }

  return ok({
    funnel: data,
    channels: {
      pushConfigured: isWebPushConfigured(),
      emailConfigured: isResendConfigured(),
      telegramConfigured: isTelegramConfigured(),
      telegramBotUsername: process.env.NEXT_PUBLIC_TELEGRAM_BOT_USERNAME || null,
    },
  });
}
