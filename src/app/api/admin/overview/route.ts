import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import {
  ADMIN_DB_SECRET,
  isAdminEmail,
  verifyAdminSessionCookie,
} from "@/lib/admin";
import { ok, serverError, unauthorized } from "@/lib/api/response";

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
  const hasCookie = await verifyAdminSessionCookie();
  const supabase = await createClient();

  if (!hasCookie) {
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return unauthorized();
    }
    if (!isAdminEmail(user.email)) {
      return NextResponse.json(
        { error: "Доступ запрещён (только для администратора)" },
        { status: 403 }
      );
    }
  }

  const since30 = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
  const [usersRes, visitsRes, listingsRes, viewsRes] = await Promise.all([
    supabase.rpc("admin_get_users", { p_secret: ADMIN_DB_SECRET }),
    supabase.rpc("admin_get_visits", { p_secret: ADMIN_DB_SECRET, p_since: since30 }),
    supabase
      .from("listings")
      .select("id, type, status, location, created_at, category:categories(name)"),
    supabase
      .from("listing_views")
      .select("id", { count: "exact", head: true }),
  ]);

  if (usersRes.error || listingsRes.error) {
    console.error("[GET /api/admin/overview] error:", {
      usersError: usersRes.error,
      listingsError: listingsRes.error,
    });
    return serverError("Не удалось загрузить аналитику");
  }

  if (visitsRes.error) {
    console.error("[GET /api/admin/overview] visitsError:", visitsRes.error);
  }

  const users = (usersRes.data ?? []) as Array<{
    id: string;
    email: string;
    full_name: string | null;
    avatar_url: string | null;
    phone: string | null;
    city: string | null;
    plan: "free" | "pro" | "max";
    ads_created_count?: number;
    services_created_count?: number;
    is_banned?: boolean;
    ban_reason?: string | null;
    banned_at?: string | null;
    created_at: string;
  }>;

  const listings = (listingsRes.data ?? []) as unknown as Array<{
    id: string;
    type: "ad" | "service";
    status: "active" | "draft" | "archived";
    location: string | null;
    created_at: string;
    category: { name: string } | { name: string }[] | null;
  }>;

  // Cities breakdown (from profiles + listings)
  const cityCounts = new Map<string, number>();
  for (const u of users) {
    const c = u.city?.trim() || "Не указан";
    cityCounts.set(c, (cityCounts.get(c) ?? 0) + 1);
  }
  for (const l of listings) {
    if (l.location?.trim()) {
      const c = l.location.trim();
      cityCounts.set(c, (cityCounts.get(c) ?? 0) + 1);
    }
  }
  const citiesBreakdown = Array.from(cityCounts.entries())
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 6);

  // Categories breakdown
  const catCounts = new Map<string, number>();
  for (const l of listings) {
    const catName = Array.isArray(l.category)
      ? l.category[0]?.name
      : l.category?.name;
    const label = catName || "Другое";
    catCounts.set(label, (catCounts.get(label) ?? 0) + 1);
  }
  const categoriesBreakdown = Array.from(catCounts.entries())
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 6);

  // Last 7 days activity (Asia/Bishkek, UTC+6)
  const dailyActivity: { label: string; users: number; listings: number }[] = [];
  for (let i = 6; i >= 0; i--) {
    const key = toBishkekDateKey(new Date(Date.now() - i * 24 * 60 * 60 * 1000));
    dailyActivity.push({
      label: formatDayLabel(key),
      users: users.filter((u) => toBishkekDateKey(u.created_at) === key).length,
      listings: listings.filter((l) => toBishkekDateKey(l.created_at) === key).length,
    });
  }

  // Site traffic (last 30 days)
  const visits = (visitsRes.data ?? []) as Array<{
    visitor_id: string;
    path: string;
    device: string;
    os: string;
    browser: string;
    referrer: string | null;
    created_at: string;
  }>;

  const countBy = (key: "device" | "os" | "browser" | "path" | "referrer", unique = true) => {
    const map = new Map<string, Set<string> | number>();
    for (const v of visits) {
      const k = (v[key] as string | null) || (key === "referrer" ? "Прямой заход" : "—");
      if (unique) {
        const s = (map.get(k) as Set<string>) ?? new Set<string>();
        s.add(v.visitor_id);
        map.set(k, s);
      } else {
        map.set(k, ((map.get(k) as number) ?? 0) + 1);
      }
    }
    return Array.from(map.entries())
      .map(([name, val]) => ({ name, count: typeof val === "number" ? val : val.size }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 6);
  };

  const todayKey = toBishkekDateKey(new Date());
  const weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
  const uniq = (arr: typeof visits) => new Set(arr.map((v) => v.visitor_id)).size;

  const dailyVisits: { label: string; visitors: number; views: number }[] = [];
  for (let i = 6; i >= 0; i--) {
    const key = toBishkekDateKey(new Date(Date.now() - i * 24 * 60 * 60 * 1000));
    const dayVisits = visits.filter((v) => toBishkekDateKey(v.created_at) === key);
    dailyVisits.push({
      label: formatDayLabel(key),
      visitors: uniq(dayVisits),
      views: dayVisits.length,
    });
  }

  const traffic = {
    visitorsToday: uniq(visits.filter((v) => toBishkekDateKey(v.created_at) === todayKey)),
    visitors7d: uniq(visits.filter((v) => new Date(v.created_at).getTime() >= weekAgo)),
    visitors30d: uniq(visits),
    pageviews30d: visits.length,
    devices: countBy("device"),
    os: countBy("os"),
    browsers: countBy("browser"),
    topPages: countBy("path", false),
    referrers: countBy("referrer"),
    dailyVisits,
  };

  const analytics = {
    traffic,
    totalUsers: users.length,
    freeUsers: users.filter((u) => !u.plan || u.plan === "free").length,
    proUsers: users.filter((u) => u.plan === "pro").length,
    maxUsers: users.filter((u) => u.plan === "max").length,
    totalListings: listings.length,
    activeListings: listings.filter((l) => l.status === "active").length,
    draftListings: listings.filter((l) => l.status === "draft").length,
    archivedListings: listings.filter((l) => l.status === "archived").length,
    adsCount: listings.filter((l) => l.type === "ad").length,
    servicesCount: listings.filter((l) => l.type === "service").length,
    totalViews: viewsRes.count ?? 0,
    citiesBreakdown,
    categoriesBreakdown,
    dailyActivity,
  };

  return ok({ analytics, users });
}
