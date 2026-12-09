import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import {
  ADMIN_DB_SECRET,
  isAdminEmail,
  verifyAdminSessionCookie,
} from "@/lib/admin";
import { uuidSchema } from "@/lib/validations/listing";
import { badRequest, notFound, ok, serverError, unauthorized } from "@/lib/api/response";

const planSchema = z.object({
  plan: z.enum(["free", "pro", "max"]),
});

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(request: NextRequest, context: RouteContext) {
  const { id } = await context.params;
  if (!uuidSchema.safeParse(id).success) {
    return notFound("Пользователь не найден");
  }

  const hasCookie = await verifyAdminSessionCookie();
  const supabase = await createClient();

  if (!hasCookie) {
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return unauthorized();
    }
    if (!isAdminEmail(user.email)) {
      return NextResponse.json(
        { error: "Доступ запрещён (только для администратора)" },
        { status: 403 }
      );
    }
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return badRequest("Некорректный JSON");
  }

  const parsed = planSchema.safeParse(body);
  if (!parsed.success) {
    return badRequest("Некорректный тариф");
  }

  const { data, error } = await supabase.rpc("admin_set_user_plan", {
    p_secret: ADMIN_DB_SECRET,
    p_user_id: id,
    p_plan: parsed.data.plan,
  });

  if (error || !data || (Array.isArray(data) && data.length === 0)) {
    console.error("[PATCH /api/admin/users/[id]/plan] error:", error);
    return serverError("Не удалось обновить тариф пользователя");
  }

  return ok({ user: Array.isArray(data) ? data[0] : data });
}
