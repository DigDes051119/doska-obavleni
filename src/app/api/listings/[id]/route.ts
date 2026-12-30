import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { updateListingSchema, uuidSchema } from "@/lib/validations/listing";
import { badRequest, notFound, ok, serverError, unauthorized } from "@/lib/api/response";
import { getPlanConfig } from "@/lib/plans";
import { removeOwnStorageUrls } from "@/lib/storage/cleanup";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: NextRequest, context: RouteContext) {
  const { id } = await context.params;
  if (!uuidSchema.safeParse(id).success) {
    return notFound("Объявление не найдено");
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return unauthorized();
  }

  const { data, error } = await supabase
    .from("listings")
    .select(
      `
      *,
      category:categories(id, slug, name, icon),
      author:profiles(id, full_name, avatar_url, phone, city, plan)
      `
    )
    .eq("id", id)
    .single();

  if (error || !data) {
    return notFound("Объявление не найдено");
  }

  if (data.user_id !== user.id) {
    const { data: viewerProfile } = await supabase
      .from("profiles")
      .select("plan")
      .eq("id", user.id)
      .maybeSingle();

    const plan = getPlanConfig(viewerProfile?.plan);
    if (plan.weeklyViewsLimit !== null) {
      const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
      const { data: recentViews } = await supabase
        .from("listing_views")
        .select("listing_id")
        .eq("viewer_id", user.id)
        .gte("viewed_at", weekAgo);

      const uniqueIds = new Set((recentViews ?? []).map((v) => v.listing_id));
      if (!uniqueIds.has(id)) {
        if (uniqueIds.size >= plan.weeklyViewsLimit) {
          return NextResponse.json(
            {
              error: `Вы достигли недельного лимита просмотров (${plan.weeklyViewsLimit}/нед) на тарифе Free. Перейдите на Pro или Max для безлимитного просмотра.`,
              limitReached: true,
            },
            { status: 403 }
          );
        }
        await supabase.from("listing_views").insert({
          viewer_id: user.id,
          listing_id: id,
        });
      }
    }
  }

  return ok({ listing: data });
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  const { id } = await context.params;
  if (!uuidSchema.safeParse(id).success) {
    return notFound("Объявление не найдено");
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return unauthorized();
  }

  const { data: profileRow } = await supabase
    .from("profiles")
    .select("plan, is_banned, ban_reason")
    .eq("id", user.id)
    .maybeSingle();

  if (profileRow?.is_banned) {
    return NextResponse.json(
      {
        error: `Ваш аккаунт заблокирован${profileRow.ban_reason ? `: ${profileRow.ban_reason}` : ""}`,
      },
      { status: 403 }
    );
  }

  if (!getPlanConfig(profileRow?.plan).canEditOrDelete) {
    return NextResponse.json(
      { error: "На тарифе Free редактирование недоступно. Перейдите на Pro или Max." },
      { status: 403 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return badRequest("Некорректный JSON");
  }

  const parsed = updateListingSchema.safeParse(body);
  if (!parsed.success) {
    return badRequest("Ошибка валидации", parsed.error.flatten());
  }

  let previousImages: string[] | null = null;
  if (parsed.data.images !== undefined) {
    const { data: existingRow } = await supabase
      .from("listings")
      .select("images")
      .eq("id", id)
      .eq("user_id", user.id)
      .maybeSingle();

    if (Array.isArray(existingRow?.images)) {
      previousImages = existingRow.images as string[];
    }
  }

  const { data, error } = await supabase
    .from("listings")
    .update(parsed.data)
    .eq("id", id)
    .eq("user_id", user.id)
    .select(
      `
      *,
      category:categories(id, slug, name, icon),
      author:profiles(id, full_name, avatar_url, phone, city, plan)
      `
    )
    .single();

  if (error || !data) {
    return notFound("Объявление не найдено или нет прав на редактирование");
  }

  if (previousImages) {
    const nextImages = new Set(Array.isArray(data.images) ? (data.images as string[]) : []);
    const removedUrls = previousImages.filter((url) => !nextImages.has(url));
    if (removedUrls.length > 0) {
      await removeOwnStorageUrls(supabase, user.id, removedUrls);
    }
  }

  return ok({ listing: data });
}

export async function DELETE(_request: NextRequest, context: RouteContext) {
  const { id } = await context.params;
  if (!uuidSchema.safeParse(id).success) {
    return notFound("Объявление не найдено");
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return unauthorized();
  }

  const { data: deletedRows, error } = await supabase
    .from("listings")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id)
    .select("images");

  if (error) {
    console.error("[DELETE /api/listings/[id]] error:", error);
    return serverError("Не удалось удалить объявление");
  }

  const deletedUrls = (deletedRows ?? []).flatMap((row) =>
    Array.isArray(row.images) ? (row.images as string[]) : []
  );
  if (deletedUrls.length > 0) {
    await removeOwnStorageUrls(supabase, user.id, deletedUrls);
  }

  return ok({ deleted: true });
}
