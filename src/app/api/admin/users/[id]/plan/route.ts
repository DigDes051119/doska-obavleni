import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { isAdminEmail } from "@/lib/admin";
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

  const supabase = await createClient();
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

  const { data, error } = await supabase
    .from("profiles")
    .update({
      plan: parsed.data.plan,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id)
    .select("id, email, full_name, plan")
    .single();

  if (error || !data) {
    console.error("[PATCH /api/admin/users/[id]/plan] error:", error);
    return serverError("Не удалось обновить тариф пользователя");
  }

  return ok({ user: data });
}
