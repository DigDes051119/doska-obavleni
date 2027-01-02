import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createListingSchema, listingsQuerySchema, uuidSchema } from "@/lib/validations/listing";
import { badRequest, ok, serverError, unauthorized } from "@/lib/api/response";
import { getPlanConfig } from "@/lib/plans";
import { ADMIN_DB_SECRET } from "@/lib/admin";
import { SITE_URL } from "@/lib/seo";
import { isWebPushConfigured, sendWebPushNotification } from "@/lib/funnel/webpush";
import {
  isResendConfigured,
  isTelegramConfigured,
  sendResendEmail,
  sendTelegramMessage,
} from "@/lib/funnel/senders";
import { checkRateLimit, escapeHtml, rateLimitResponse } from "@/lib/security";

const PUBLIC_LISTING_SELECT = `
  id, user_id, category_id, type, title, description, price, currency, location, contact_type, images, status, home_visit, age_group, gender, trust_tags, views_count, contact_clicks, created_at, updated_at,
  category:categories(id, slug, name, icon),
  author:profiles(id, full_name, avatar_url, city, instagram_url, address_2gis, plan)
`;

const INNER_LISTING_SELECT = `
  id, user_id, category_id, type, title, description, price, currency, location, contact_type, images, status, home_visit, age_group, gender, trust_tags, views_count, contact_clicks, created_at, updated_at,
  category:categories(id, slug, name, icon),
  author:profiles!inner(id, full_name, avatar_url, city, instagram_url, address_2gis, plan)
`;

interface RadarMatchRow {
  radar_id: string;
  query: string;
  notify_push: boolean;
  notify_email: string | null;
  push_target: { endpoint: string; p256dh: string; auth: string } | null;
  telegram_chat_id: number | null;
}

async function dispatchRadarNotifications(
  supabase: Awaited<ReturnType<typeof createClient>>,
  listing: { id: string; title: string; price: number | null; currency: string; location: string | null }
) {
  try {
    const { data, error } = await supabase.rpc("radar_find_matches_for_listing", {
      p_secret: ADMIN_DB_SECRET,
      p_listing_id: listing.id,
    });
    if (error || !Array.isArray(data) || data.length === 0) return;

    const matches = data as RadarMatchRow[];
    const priceLabel =
      listing.price !== null && listing.price !== undefined
        ? ` · ${new Intl.NumberFormat("ru-RU").format(listing.price)} ${listing.currency === "USD" ? "$" : "сом"}`
        : "";
    const detailUrl = `${SITE_URL}/listings/${listing.id}`;

    await Promise.allSettled(
      matches.map(async (match) => {
        const tasks: Promise<unknown>[] = [];
        const bodyText = `${listing.title}${priceLabel}${listing.location ? ` (${listing.location})` : ""}`;

        if (match.notify_push && match.push_target && isWebPushConfigured()) {
          tasks.push(
            sendWebPushNotification(match.push_target, {
              title: `Радар Kido Desk: «${match.query}»`,
              body: bodyText,
              url: detailUrl,
              tag: `kido-radar-${match.radar_id}-${listing.id}`,
            }).then(async (res) => {
              if (res.expired && match.push_target) {
                await supabase.rpc("admin_deactivate_push", {
                  p_secret: ADMIN_DB_SECRET,
                  p_endpoint: match.push_target.endpoint,
                });
              }
            })
          );
        }

        if (match.telegram_chat_id && isTelegramConfigured()) {
          tasks.push(
            sendTelegramMessage({
              chatId: match.telegram_chat_id,
              text: `<b>Радар Kido Desk: нашлось по запросу «${escapeHtml(match.query)}»</b>\n${escapeHtml(bodyText)}\n<a href="${detailUrl}">Открыть объявление →</a>`,
            })
          );
        }

        if (match.notify_email && isResendConfigured()) {
          tasks.push(
            sendResendEmail({
              to: match.notify_email,
              subject: `Радар Kido Desk: нашлось по запросу «${match.query}»`,
              html: `<div style="font-family:sans-serif;padding:24px;background:#e9f0fb"><div style="max-width:480px;margin:0 auto;background:#fff;border-radius:24px;padding:24px"><div style="color:#007de4;font-weight:700;font-size:12px;margin-bottom:8px">KIDO DESK · РАДАР ТОВАРА</div><h2 style="margin:0 0 8px;color:#323232">Нашлось по запросу «${escapeHtml(match.query)}»</h2><p style="color:#4a5568;margin:0 0 18px">${escapeHtml(bodyText)}</p><a href="${detailUrl}" style="display:inline-block;background:#007de4;color:#fff;text-decoration:none;padding:12px 20px;border-radius:999px;font-weight:600">Открыть объявление</a></div></div>`,
            })
          );
        }

        await Promise.allSettled(tasks);
      })
    );
  } catch (err) {
    console.error("[dispatchRadarNotifications] error:", err);
  }
}

export async function GET(request: NextRequest) {
  const rawParams = Object.fromEntries(request.nextUrl.searchParams.entries());
  const parsed = listingsQuerySchema.safeParse(rawParams);

  if (!parsed.success) {
    return badRequest("Некорректные параметры запроса", parsed.error.flatten());
  }

  const { type, catalog, q, category_id, minPrice, maxPrice, age_group, gender, ids, sort, page, limit } = parsed.data;
  const from = (page - 1) * limit;
  const to = from + limit - 1;

  const supabase = await createClient();

  const useInnerAuthor = catalog === "stores" || catalog === "used";
  let query = supabase
    .from("listings")
    .select(useInnerAuthor ? INNER_LISTING_SELECT : PUBLIC_LISTING_SELECT, { count: "exact" })
    .eq("status", "active");

  if (catalog === "stores") {
    query = query.eq("type", "ad").in("author.plan", ["pro", "max"]);
  } else if (catalog === "used") {
    query = query.eq("type", "ad").eq("author.plan", "free");
  } else if (catalog === "clinics") {
    query = query.eq("type", "service").eq("category_id", 9);
  } else if (catalog === "services") {
    query = query.eq("type", "service").neq("category_id", 9);
  }

  if (ids) {
    const validIds = ids
      .split(",")
      .map((s) => s.trim())
      .filter((s) => uuidSchema.safeParse(s).success)
      .slice(0, 30);
    if (validIds.length === 0) {
      return ok({
        listings: [],
        pagination: { page: 1, limit, total: 0, totalPages: 0 },
      });
    }
    query = query.in("id", validIds);
  }

  if (type) query = query.eq("type", type);
  if (category_id) query = query.eq("category_id", category_id);
  if (age_group) {
    query = query.or(`age_group.eq.${age_group},age_group.eq.all`);
  }
  if (gender && gender !== "any") {
    query = query.or(`gender.eq.${gender},gender.eq.any`);
  }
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

  return NextResponse.json(
    {
      listings: sortedListings,
      pagination: {
        page,
        limit,
        total: count ?? 0,
        totalPages: Math.ceil((count ?? 0) / limit),
      },
    },
    {
      status: 200,
      headers: {
        "Cache-Control": "public, s-maxage=30, stale-while-revalidate=120",
      },
    }
  );
}

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return unauthorized();
  }

  const rl = checkRateLimit(`create_listing:${user.id}`, 10, 60 * 1000);
  if (!rl.allowed) {
    return rateLimitResponse(
      rl.retryAfterSec,
      "Слишком много объявлений за короткое время. Подождите минуту."
    );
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

  if (data.status === "active") {
    await dispatchRadarNotifications(supabase, {
      id: data.id,
      title: data.title,
      price: data.price,
      currency: data.currency,
      location: data.location,
    });
  }

  return ok({ listing: data }, 201);
}
