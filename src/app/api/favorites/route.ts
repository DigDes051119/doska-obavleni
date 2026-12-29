import { NextRequest } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { uuidSchema } from "@/lib/validations/listing";
import { badRequest, ok, serverError, unauthorized } from "@/lib/api/response";

export const dynamic = "force-dynamic";

const addFavoriteSchema = z.object({
  listing_id: uuidSchema,
});

export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return unauthorized();
  }

  const { data, error } = await supabase
    .from("user_favorites")
    .select("listing_id")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  if (error) {
    console.error("[GET /api/favorites]", error);
    return serverError("Не удалось загрузить избранное");
  }

  return ok({
    ids: (data ?? []).map((row) => row.listing_id as string),
  });
}

export async function POST(request: NextRequest) {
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

  const parsed = addFavoriteSchema.safeParse(body);
  if (!parsed.success) {
    return badRequest("Некорректный ID объявления", parsed.error.flatten());
  }

  const { error } = await supabase
    .from("user_favorites")
    .upsert(
      { user_id: user.id, listing_id: parsed.data.listing_id },
      { onConflict: "user_id,listing_id" }
    );

  if (error) {
    console.error("[POST /api/favorites]", error);
    return serverError("Не удалось добавить в избранное");
  }

  return ok({ ok: true }, 201);
}

export async function DELETE(request: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return unauthorized();
  }

  const listingId = request.nextUrl.searchParams.get("listing_id") ?? "";
  if (!uuidSchema.safeParse(listingId).success) {
    return badRequest("Некорректный ID объявления");
  }

  const { error } = await supabase
    .from("user_favorites")
    .delete()
    .eq("user_id", user.id)
    .eq("listing_id", listingId);

  if (error) {
    console.error("[DELETE /api/favorites]", error);
    return serverError("Не удалось удалить из избранного");
  }

  return ok({ ok: true });
}
