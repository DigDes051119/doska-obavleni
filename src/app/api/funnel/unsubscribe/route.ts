import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const token = searchParams.get("token")?.trim() ?? "";

  let done = false;
  if (token) {
    const supabase = await createClient();
    const { data, error } = await supabase.rpc("funnel_unsubscribe_by_token", {
      p_token: token,
    });
    if (!error && data === true) {
      done = true;
    }
  }

  const html = `<!DOCTYPE html>
<html lang="ru">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>Отписка от рассылки — Kido Desk</title>
</head>
<body style="margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;padding:24px;background:#e9f0fb;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#323232;">
  <div style="max-width:380px;width:100%;background:#fff;border-radius:28px;padding:28px;text-align:center;box-shadow:0 6px 24px rgba(0,30,80,0.06);">
    <h1 style="margin:0 0 10px;font-size:20px;">${done ? "Вы отписались" : "Ссылка недействительна"}</h1>
    <p style="margin:0 0 20px;font-size:14px;line-height:1.5;color:#64748b;">
      ${
        done
          ? "Мы больше не будем присылать вам письма и дайджесты от Kido Desk. Вы всегда можете вернуться на сайт."
          : "Не удалось найти подписку по этой ссылке. Возможно, вы уже отписались ранее."
      }
    </p>
    <a href="/" style="display:inline-block;background:#007de4;color:#fff;text-decoration:none;font-size:14px;font-weight:600;padding:12px 24px;border-radius:999px;">Вернуться на Kido Desk</a>
  </div>
</body>
</html>`;

  return new Response(html, {
    status: 200,
    headers: { "Content-Type": "text/html; charset=utf-8" },
  });
}
