import { createClient } from "@/lib/supabase/server";
import { ok, serverError, unauthorized } from "@/lib/api/response";
import { getPlanConfig } from "@/lib/plans";

export const dynamic = "force-dynamic";

const BISHKEK_OFFSET_MS = 6 * 60 * 60 * 1000;

function toBishkekDateKey(date: Date | string): string {
  const ms = typeof date === "string" ? Date.parse(date) : date.getTime();
  return new Date(ms + BISHKEK_OFFSET_MS).toISOString().slice(0, 10);
}

function formatDayLabel(dateKey: string): string {
  const [, month, day] = dateKey.split("-");
  return `${day}.${month}`;
}

export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return unauthorized();
  }

  const [profileRes, listingsRes] = await Promise.all([
    supabase
      .from("profiles")
      .select("plan, instagram_url, phone")
      .eq("id", user.id)
      .single(),
    supabase
      .from("listings")
      .select(
        "id, title, type, status, price, currency, images, views_count, contact_clicks, created_at, category:categories(name)"
      )
      .eq("user_id", user.id)
      .order("views_count", { ascending: false }),
  ]);

  if (listingsRes.error) {
    console.error("[GET /api/my-listings/analytics] listings error:", listingsRes.error);
    return serverError("Не удалось загрузить статистику");
  }

  const plan = profileRes.data?.plan ?? "free";
  const hasAccess = getPlanConfig(plan).hasCardStats;

  const rawListings = (listingsRes.data ?? []) as unknown as Array<{
    id: string;
    title: string;
    type: "ad" | "service";
    status: "active" | "draft" | "archived";
    price: number | null;
    currency: string;
    images: string[] | null;
    views_count: number | null;
    contact_clicks: number | null;
    created_at: string;
    category: { name: string } | { name: string }[] | null;
  }>;

  const totalViews = rawListings.reduce((sum, l) => sum + (l.views_count ?? 0), 0);
  const totalClicks = rawListings.reduce((sum, l) => sum + (l.contact_clicks ?? 0), 0);

  if (!hasAccess) {
    return ok({
      locked: true,
      plan,
      summary: {
        totalListings: rawListings.length,
        totalViews,
        totalClicks,
      },
    });
  }

  const since30 = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
  const visitsRes = await supabase.rpc("get_my_listing_visits", {
    p_since: since30,
  });

  if (visitsRes.error) {
    console.error("[GET /api/my-listings/analytics] visits error:", visitsRes.error);
  }

  const visits = (visitsRes.data ?? []) as Array<{
    visitor_id: string;
    path: string;
    device: string;
    os: string;
    browser: string;
    referrer: string | null;
    created_at: string;
  }>;

  const uniqueVisitors30d = new Set(visits.map((v) => v.visitor_id)).size;
  const profilePath = `/users/${user.id}`;
  const profileVisits30d = visits.filter((v) => v.path === profilePath).length;

  const visitsByListingId = new Map<string, number>();
  for (const v of visits) {
    if (v.path.startsWith("/listings/")) {
      const id = v.path.slice("/listings/".length);
      visitsByListingId.set(id, (visitsByListingId.get(id) ?? 0) + 1);
    }
  }

  const dailyVisits: { label: string; visitors: number; views: number }[] = [];
  for (let i = 6; i >= 0; i--) {
    const key = toBishkekDateKey(new Date(Date.now() - i * 24 * 60 * 60 * 1000));
    const dayRows = visits.filter((v) => toBishkekDateKey(v.created_at) === key);
    dailyVisits.push({
      label: formatDayLabel(key),
      visitors: new Set(dayRows.map((r) => r.visitor_id)).size,
      views: dayRows.length,
    });
  }

  const countUniqueBy = (key: "device" | "referrer") => {
    const map = new Map<string, Set<string>>();
    for (const v of visits) {
      const raw = v[key];
      const label = raw?.trim() || (key === "referrer" ? "Прямой заход" : "—");
      const set = map.get(label) ?? new Set<string>();
      set.add(v.visitor_id);
      map.set(label, set);
    }
    return Array.from(map.entries())
      .map(([name, set]) => ({ name, count: set.size }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);
  };

  const listings = rawListings.map((l) => {
    const views = l.views_count ?? 0;
    const clicks = l.contact_clicks ?? 0;
    const ctr = views > 0 ? Math.round((clicks / views) * 1000) / 10 : 0;
    const categoryName = Array.isArray(l.category)
      ? l.category[0]?.name ?? null
      : l.category?.name ?? null;
    const photosCount = l.images?.length ?? 0;

    return {
      id: l.id,
      title: l.title,
      type: l.type,
      status: l.status,
      price: l.price,
      currency: l.currency,
      image: l.images?.[0] ?? null,
      categoryName,
      views,
      clicks,
      ctr,
      visits30d: visitsByListingId.get(l.id) ?? 0,
      photosCount,
    };
  });

  const tips: string[] = [];
  if (!profileRes.data?.instagram_url?.trim()) {
    tips.push("Укажите Instagram в профиле — на тарифе Pro это повышает доверие и даёт дополнительные переходы.");
  }
  const lowPhotoActive = listings.find((l) => l.status === "active" && l.photosCount < 4);
  if (lowPhotoActive) {
    tips.push(`Добавьте ещё фото в «${lowPhotoActive.title}» — карточки с 4+ фото получают больше кликов.`);
  }
  const lowCtr = listings.find((l) => l.status === "active" && l.views >= 15 && l.ctr < 5);
  if (lowCtr) {
    tips.push(`У «${lowCtr.title}» много просмотров (${lowCtr.views}), но низкая конверсия — попробуйте уточнить цену или описание.`);
  }

  return ok({
    locked: false,
    plan,
    summary: {
      totalListings: rawListings.length,
      activeListings: rawListings.filter((l) => l.status === "active").length,
      totalViews,
      totalClicks,
      ctr: totalViews > 0 ? Math.round((totalClicks / totalViews) * 1000) / 10 : 0,
      uniqueVisitors30d,
      pageviews30d: visits.length,
      profileVisits30d,
    },
    dailyVisits,
    devices: countUniqueBy("device"),
    referrers: countUniqueBy("referrer"),
    listings,
    tips: tips.slice(0, 3),
  });
}
