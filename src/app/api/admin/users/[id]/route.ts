import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import {
  ADMIN_DB_SECRET,
  isAdminEmail,
  verifyAdminSessionCookie,
} from "@/lib/admin";
import { uuidSchema } from "@/lib/validations/listing";
import { notFound, ok, serverError, unauthorized } from "@/lib/api/response";

type RouteContext = { params: Promise<{ id: string }> };

export async function DELETE(_request: NextRequest, context: RouteContext) {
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

    if (!user) return unauthorized();
    if (!isAdminEmail(user.email)) {
      return NextResponse.json(
        { error: "Доступ запрещён (только для администратора)" },
        { status: 403 }
      );
    }
  }

  const { data, error } = await supabase.rpc("admin_delete_user", {
    p_secret: ADMIN_DB_SECRET,
    p_user_id: id,
  });

  if (error) {
    console.error("[DELETE /api/admin/users/[id]] error:", error);
    return serverError("Не удалось удалить пользователя");
  }

  if (!data) {
    return notFound("Пользователь не найден");
  }

  return ok({ deleted: true });
}
