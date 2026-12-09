import { NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { notFound, ok, serverError } from "@/lib/api/response";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: NextRequest, context: RouteContext) {
  const { id } = await context.params;
  const supabase = await createClient();

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("id, full_name, avatar_url, phone, city, plan, created_at")
    .eq("id", id)
    .maybeSingle();

  if (profileError) {
    return serverError(profileError.message);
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
    return serverError(listingsError.message);
  }

  return ok({
    profile,
    listings: listings ?? [],
  });
}
