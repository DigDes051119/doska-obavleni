import { NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { updateProfileSchema } from "@/lib/validations/listing";
import { badRequest, ok, serverError, unauthorized } from "@/lib/api/response";

const PROFILE_COLS =
  "id, full_name, avatar_url, phone, city, instagram_url, address_2gis, plan, created_at, updated_at";

export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return unauthorized();
  }

  const { data, error } = await supabase
    .from("profiles")
    .select(PROFILE_COLS)
    .eq("id", user.id)
    .maybeSingle();

  if (error) {
    console.error("[GET /api/profile] error:", error);
    return serverError("Не удалось загрузить профиль");
  }

  if (!data) {
    const fallbackProfile = {
      id: user.id,
      email: user.email ?? "",
      full_name:
        (user.user_metadata?.full_name as string | undefined) ||
        (user.user_metadata?.name as string | undefined) ||
        "",
      avatar_url:
        (user.user_metadata?.avatar_url as string | undefined) ||
        (user.user_metadata?.picture as string | undefined) ||
        null,
      phone: null,
      city: null,
      plan: "free" as const,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    return ok({ profile: fallbackProfile });
  }

  return ok({ profile: { ...data, email: user.email ?? "" } });
}

export async function PATCH(request: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return unauthorized();
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return badRequest("Некорректный JSON");
  }

  const parsed = updateProfileSchema.safeParse(body);
  if (!parsed.success) {
    return badRequest("Ошибка валидации", parsed.error.flatten());
  }

  const { data: existing } = await supabase
    .from("profiles")
    .select("id")
    .eq("id", user.id)
    .maybeSingle();

  let data;
  let error;

  if (!existing) {
    const res = await supabase
      .from("profiles")
      .insert({
        id: user.id,
        email: user.email ?? "",
        ...parsed.data,
      })
      .select(PROFILE_COLS)
      .single();
    data = res.data;
    error = res.error;
  } else {
    const res = await supabase
      .from("profiles")
      .update({
        ...parsed.data,
        updated_at: new Date().toISOString(),
      })
      .eq("id", user.id)
      .select(PROFILE_COLS)
      .single();
    data = res.data;
    error = res.error;
  }

  if (error || !data) {
    console.error("[PATCH /api/profile] error:", error);
    return serverError("Не удалось обновить профиль");
  }

  return ok({ profile: { ...data, email: user.email ?? "" } });
}
