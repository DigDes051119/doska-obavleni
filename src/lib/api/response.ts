import { NextResponse } from "next/server";

export function ok<T>(data: T, status = 200) {
  return NextResponse.json(data, { status });
}

export function badRequest(message: string, details?: unknown) {
  return NextResponse.json({ error: message, details }, { status: 400 });
}

export function unauthorized(message = "Требуется авторизация") {
  return NextResponse.json({ error: message }, { status: 401 });
}

export function notFound(message = "Не найдено") {
  return NextResponse.json({ error: message }, { status: 404 });
}

export function serverError(message = "Внутренняя ошибка сервера") {
  return NextResponse.json({ error: message }, { status: 500 });
}
