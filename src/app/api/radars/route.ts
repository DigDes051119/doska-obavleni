import { NextRequest } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { ageGroupSchema, listingTypeSchema } from "@/lib/validations/listing";
import { badRequest, ok, serverError } from "@/lib/api/response";
import {
  checkRateLimit,
  getClientIp,
  isAllowedPushEndpoint,
  rateLimitResponse,
} from "@/lib/security";

export const dynamic = "force-dynamic";

const createRadarSchema = z.object({
  query: z
    .string()
    .trim()
    .min(2, "Введите минимум 2 символа")
    .max(100, "Запрос слишком длинный"),
  listing_type: listingTypeSchema.optional().default("ad"),
  category_id: z.number().int().positive().nullable().optional(),
  max_price: z.number().nonnegative().nullable().optional(),
  age_group: ageGroupSchema.nullable().optional(),
  visitor_id: z.string().trim().min(8).max(80).nullable().optional(),
  notify_push: z.boolean().optional().default(true),
  notify_email: z
    .string()
    .trim()
    .max(200)
    .transform((v) => (v === "" ? null : v))
    .refine(
      (v) => v === null || z.string().email().safeParse(v).success,
      "Укажите корректный email"
    )
    .nullable()
    .optional(),
  push_endpoint: z
    .string()
    .trim()
    .url()
    .max(1000)
    .refine(isAllowedPushEndpoint, "Недопустимый Push-сервер")
    .nullable()
    .optional(),
});

export async function GET(request: NextRequest) {
  const visitorId = request.nextUrl.searchParams.get("visitor_id")?.trim() || null;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user && (!visitorId || visitorId.length < 8)) {
    return ok({ radars: [] });
  }

  const { data, error } = await supabase.rpc("radar_list", {
    p_visitor_id: visitorId,
    p_user_id: user?.id ?? null,
  });

  if (error) {
    console.error("[GET /api/radars]", error);
    return serverError("Не удалось загрузить радары");
  }

  return ok({ radars: Array.isArray(data) ? data : [] });
}

export async function POST(request: NextRequest) {
  const ip = getClientIp(request);
  const rl = checkRateLimit(`radars:${ip}`, 10, 60 * 1000);
  if (!rl.allowed) {
    return rateLimitResponse(rl.retryAfterSec);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return badRequest("Некорректный JSON");
  }

  const parsed = createRadarSchema.safeParse(body);
  if (!parsed.success) {
    return badRequest("Проверьте поля радара", parsed.error.flatten());
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const d = parsed.data;
  if (!user && (!d.visitor_id || d.visitor_id.length < 8)) {
    return badRequest("Не удалось определить устройство");
  }

  const { data, error } = await supabase.rpc("radar_create", {
    p_query: d.query,
    p_listing_type: d.listing_type,
    p_category_id: d.category_id ?? null,
    p_max_price: d.max_price ?? null,
    p_age_group: d.age_group ?? null,
    p_visitor_id: d.visitor_id ?? null,
    p_user_id: user?.id ?? null,
    p_notify_push: d.notify_push,
    p_notify_email: d.notify_email ?? user?.email ?? null,
    p_push_endpoint: d.push_endpoint ?? null,
  });

  if (error) {
    console.error("[POST /api/radars]", error);
    return serverError("Не удалось создать радар");
  }

  return ok({ radar: data }, 201);
}
