import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import {
  ADMIN_DB_SECRET,
  isAdminEmail,
  verifyAdminSessionCookie,
} from "@/lib/admin";
import { ok, serverError, unauthorized } from "@/lib/api/response";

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

  const [usersRes, listingsRes, viewsRes] = await Promise.all([
    supabase.rpc("admin_get_users", { p_secret: ADMIN_DB_SECRET }),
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

  // Last 7 days activity
  const dailyActivity: { label: string; users: number; listings: number }[] = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const key = d.toISOString().slice(0, 10);
    const label = d.toLocaleDateString("ru-RU", { day: "2-digit", month: "2-digit" });
    dailyActivity.push({
      label,
      users: users.filter((u) => u.created_at.slice(0, 10) === key).length,
      listings: listings.filter((l) => l.created_at.slice(0, 10) === key).length,
    });
  }

  const analytics = {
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
