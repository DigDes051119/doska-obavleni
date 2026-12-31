import { NextRequest, NextResponse } from "next/server";
import {
  ADMIN_COOKIE_NAME,
  createAdminSessionToken,
  verifyAdminCredentials,
} from "@/lib/admin";
import { badRequest, unauthorized } from "@/lib/api/response";
import { checkRateLimit, getClientIp, rateLimitResponse } from "@/lib/security";

export async function POST(request: NextRequest) {
  const ip = getClientIp(request);
  const rl = checkRateLimit(`admin_login:${ip}`, 5, 15 * 60 * 1000);
  if (!rl.allowed) {
    return rateLimitResponse(
      rl.retryAfterSec,
      "Слишком много попыток входа. Попробуйте через несколько минут."
    );
  }

  let body: { username?: string; password?: string };
  try {
    body = await request.json();
  } catch {
    return badRequest("Некорректный JSON");
  }

  const username = typeof body.username === "string" ? body.username : "";
  const password = typeof body.password === "string" ? body.password : "";

  if (username.length > 200 || password.length > 200) {
    return badRequest("Некорректные данные для входа");
  }

  if (!verifyAdminCredentials(username, password)) {
    await new Promise((r) => setTimeout(r, 300));
    return unauthorized("Неверный логин или пароль");
  }

  let token: string;
  try {
    token = await createAdminSessionToken();
  } catch {
    return NextResponse.json(
      { error: "Серверная авторизация админа не настроена" },
      { status: 503 }
    );
  }

  const res = NextResponse.json({ ok: true });
  res.cookies.set(ADMIN_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "strict",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
  return res;
}
