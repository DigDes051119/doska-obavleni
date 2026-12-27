import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createListingSchema, listingsQuerySchema } from "@/lib/validations/listing";
import { badRequest, ok, serverError, unauthorized } from "@/lib/api/response";
import { getPlanConfig } from "@/lib/plans";

const PUBLIC_LISTING_SELECT = `
  id, user_id, category_id, type, title, description, price, currency, location, contact_type, images, status, home_visit, views_count, contact_clicks, created_at, updated_at,
  category:categories(id, slug, name, icon),
  author:profiles(id, full_name, avatar_url, city, instagram_url, address_2gis, plan)
`;

export async function GET(request: NextRequest) {
  const rawParams = Object.fromEntries(request.nextUrl.searchParams.entries());
  const parsed = listingsQuerySchema.safeParse(rawParams);

  if (!parsed.success) {
    return badRequest("Некорректные параметры запроса", parsed.error.flatten());
  }

  const { type, q, category_id, minPrice, maxPrice, sort, page, limit } = parsed.data;
  const from = (page - 1) * limit;
  const to = from + limit - 1;

  const supabase = await createClient();

  let query = supabase
    .from("listings")
    .select(PUBLIC_LISTING_SELECT, { count: "exact" })
    .eq("status", "active");

  if (type) query = query.eq("type", type);
  if (category_id) query = query.eq("category_id", category_id);
  if (minPrice !== undefined) query = query.gte("price", minPrice);
  if (maxPrice !== undefined) query = query.lte("price", maxPrice);
  if (q) {
    const safeQ = q.replace(/[%_\\,()"']/g, " ").trim();
    if (safeQ.length > 0) {
      query = query.or(`title.ilike.%${safeQ}%,description.ilike.%${safeQ}%`);
    }
  }

  if (sort === "price_asc") {
    query = query.order("price", { ascending: true, nullsFirst: false });
  } else if (sort === "price_desc") {
    query = query.order("price", { ascending: false, nullsFirst: false });
  } else {
    query = query.order("created_at", { ascending: false });
  }

  const { data, count, error } = await query.range(from, to);

  if (error) {
    console.error("[GET /api/listings] error:", error);
    return serverError("Не удалось загрузить объявления");
  }

  const rawListings = (data ?? []) as unknown as Array<{
    author?: { plan?: string | null } | Array<{ plan?: string | null }> | null;
    [key: string]: unknown;
  }>;

  const sortedListings =
    sort === "newest"
      ? [...rawListings].sort((a, b) => {
          const planA = Array.isArray(a.author) ? a.author[0]?.plan : a.author?.plan;
          const planB = Array.isArray(b.author) ? b.author[0]?.plan : b.author?.plan;
          return getPlanConfig(planB).priorityWeight - getPlanConfig(planA).priorityWeight;
        })
      : rawListings;

  return ok({
    listings: sortedListings,
    pagination: {
      page,
      limit,
      total: count ?? 0,
      totalPages: Math.ceil((count ?? 0) / limit),
    },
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

  const parsed = createListingSchema.safeParse(body);
  if (!parsed.success) {
    return badRequest("Ошибка валидации", parsed.error.flatten());
  }

  // Verify category exists and matches the selected listing type
  const { data: cat } = await supabase
    .from("categories")
    .select("id, type")
    .eq("id", parsed.data.category_id)
    .maybeSingle();

  if (!cat || cat.type !== parsed.data.type) {
    return badRequest("Некорректная категория для выбранного типа");
  }

  // Ensure profile row exists and fetch tariff limits
  let { data: profileRow } = await supabase
    .from("profiles")
    .select("plan, ads_created_count, services_created_count, is_banned, ban_reason")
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

  if (!profileRow) {
    const { data: createdProfile, error: insertProfileError } = await supabase
      .from("profiles")
      .insert({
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
      })
      .select("plan, ads_created_count, services_created_count, is_banned, ban_reason")
      .single();

    if (insertProfileError) {
      console.error("[POST /api/listings] profile insert error:", insertProfileError);
      return serverError("Не удалось подготовить профиль пользователя");
    }
    profileRow = createdProfile;
  }

  const plan = getPlanConfig(profileRow?.plan);

  if (parsed.data.images.length > plan.maxPhotos) {
    return badRequest(
      `На тарифе ${plan.name} можно загрузить максимум ${plan.maxPhotos} фото`,
      { limitReached: true, limitType: "photos" }
    );
  }

  if (plan.id === "free") {
    const lifetimeAds = profileRow?.ads_created_count ?? 0;
    const lifetimeServices = profileRow?.services_created_count ?? 0;

    if (parsed.data.type === "ad" && lifetimeAds >= (plan.maxAds ?? 2)) {
      return badRequest(
        "Лимит тарифа Free исчерпан (2 из 2 объявлений). Удаление карточек не сбрасывает лимит. Перейдите на Pro или Max.",
        { limitReached: true, limitType: "ads" }
      );
    }
    if (
      parsed.data.type === "service" &&
      lifetimeServices >= (plan.maxServices ?? 1)
    ) {
      return badRequest(
        "Лимит тарифа Free исчерпан (1 из 1 услуги). Удаление карточек не сбрасывает лимит. Перейдите на Pro или Max.",
        { limitReached: true, limitType: "services" }
      );
    }
  } else if (plan.maxTotalListings !== null) {
    const { count } = await supabase
      .from("listings")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id);

    if ((count ?? 0) >= plan.maxTotalListings) {
      return badRequest(
        `На тарифе ${plan.name} достигнут лимит публикаций (${plan.maxTotalListings}). Перейдите на Max.`,
        { limitReached: true, limitType: "total" }
      );
    }
  }

  const { data, error } = await supabase
    .from("listings")
    .insert({
      ...parsed.data,
      user_id: user.id,
    })
    .select(
      `
      *,
      category:categories(id, slug, name, icon),
      author:profiles(id, full_name, avatar_url, phone, city, plan)
      `
    )
    .single();

  if (error) {
    console.error("[POST /api/listings] insert error:", error);
    return serverError("Не удалось создать объявление");
  }

  return ok({ listing: data }, 201);
}
