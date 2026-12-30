import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { listingTypeSchema } from "@/lib/validations/listing";
import { badRequest, ok, serverError } from "@/lib/api/response";

export async function GET(request: NextRequest) {
  const typeParam = request.nextUrl.searchParams.get("type");

  if (typeParam) {
    const parsed = listingTypeSchema.safeParse(typeParam);
    if (!parsed.success) {
      return badRequest("Некорректный тип категории (ожидается ad или service)");
    }
  }

  const supabase = await createClient();
  let query = supabase
    .from("categories")
    .select("*")
    .order("sort_order", { ascending: true });

  if (typeParam) {
    query = query.eq("type", typeParam);
  }

  const { data, error } = await query;

  if (error) {
    return serverError(error.message);
  }

  return NextResponse.json(
    { categories: data ?? [] },
    {
      status: 200,
      headers: {
        "Cache-Control": "public, s-maxage=600, stale-while-revalidate=1800",
      },
    }
  );
}
