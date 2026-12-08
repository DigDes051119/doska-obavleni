import { NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { listingStatusSchema, listingTypeSchema } from "@/lib/validations/listing";
import { badRequest, ok, serverError, unauthorized } from "@/lib/api/response";

export async function GET(request: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return unauthorized();
  }

  const statusParam = request.nextUrl.searchParams.get("status");
  const typeParam = request.nextUrl.searchParams.get("type");

  if (statusParam && !listingStatusSchema.safeParse(statusParam).success) {
    return badRequest("Некорректный статус");
  }
  if (typeParam && !listingTypeSchema.safeParse(typeParam).success) {
    return badRequest("Некорректный тип");
  }

  let query = supabase
    .from("listings")
    .select(
      `
      *,
      category:categories(id, slug, name, icon)
      `
    )
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  if (statusParam) query = query.eq("status", statusParam);
  if (typeParam) query = query.eq("type", typeParam);

  const { data, error } = await query;

  if (error) {
    return serverError(error.message);
  }

  return ok({ listings: data ?? [] });
}
