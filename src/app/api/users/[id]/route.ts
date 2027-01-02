import { NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { uuidSchema } from "@/lib/validations/listing";
import { notFound, ok, serverError, unauthorized } from "@/lib/api/response";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: NextRequest, context: RouteContext) {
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

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("id, full_name, avatar_url, phone, city, instagram_url, plan, created_at")
    .eq("id", id)
    .maybeSingle();

  if (profileError) {
    console.error("[GET /api/users/[id]] profile error:", profileError);
    return serverError("Не удалось загрузить профиль");
  }
  if (!profile) {
    return notFound("Пользователь не найден");
  }

  const { data: listings, error: listingsError } = await supabase
    .from("listings")
    .select(
      `
      *,
      category:categories(id, slug, name, icon),
      author:profiles(id, full_name, avatar_url, phone, city, plan)
      `
    )
    .eq("user_id", id)
    .eq("status", "active")
    .order("created_at", { ascending: false });

  if (listingsError) {
    console.error("[GET /api/users/[id]] listings error:", listingsError);
    return serverError("Не удалось загрузить объявления пользователя");
  }

  return ok({
    profile,
    listings: listings ?? [],
  });
}
