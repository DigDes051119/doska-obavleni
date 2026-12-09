import { NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createListingSchema, listingsQuerySchema } from "@/lib/validations/listing";
import { badRequest, ok, serverError, unauthorized } from "@/lib/api/response";
import { getPlanConfig } from "@/lib/plans";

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
    .select(
      `
      *,
      category:categories(id, slug, name, icon),
      author:profiles(id, full_name, avatar_url, phone, city, plan)
      `,
      { count: "exact" }
    )
    .eq("status", "active");

  if (type) query = query.eq("type", type);
  if (category_id) query = query.eq("category_id", category_id);
  if (minPrice !== undefined) query = query.gte("price", minPrice);
  if (maxPrice !== undefined) query = query.lte("price", maxPrice);
  if (q) {
    query = query.or(`title.ilike.%${q}%,description.ilike.%${q}%`);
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
    return serverError(error.message);
  }

  return ok({
    listings: data ?? [],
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

  // Check user's tariff limits
  const { data: profileRow } = await supabase
    .from("profiles")
    .select("plan, ads_created_count, services_created_count")
    .eq("id", user.id)
    .maybeSingle();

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
    return serverError(error.message);
  }

  return ok({ listing: data }, 201);
}
