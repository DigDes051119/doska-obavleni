import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isAdminEmail } from "@/lib/admin";
import { ok, serverError, unauthorized } from "@/lib/api/response";

export async function GET() {
  const supabase = await createClient();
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

  const [profilesRes, listingsRes, viewsRes] = await Promise.all([
    supabase
      .from("profiles")
      .select(
        "id, email, full_name, avatar_url, phone, city, plan, ads_created_count, services_created_count, created_at"
      )
      .order("created_at", { ascending: false }),
    supabase.from("listings").select("id, type, status"),
    supabase
      .from("listing_views")
      .select("id", { count: "exact", head: true }),
  ]);

  if (profilesRes.error || listingsRes.error) {
    console.error("[GET /api/admin/overview] error:", {
      profilesError: profilesRes.error,
      listingsError: listingsRes.error,
    });
    return serverError("Не удалось загрузить аналитику");
  }

  const users = profilesRes.data ?? [];
  const listings = listingsRes.data ?? [];

  const analytics = {
    totalUsers: users.length,
    freeUsers: users.filter((u) => !u.plan || u.plan === "free").length,
    proUsers: users.filter((u) => u.plan === "pro").length,
    maxUsers: users.filter((u) => u.plan === "max").length,
    totalListings: listings.length,
    activeListings: listings.filter((l) => l.status === "active").length,
    adsCount: listings.filter((l) => l.type === "ad").length,
    servicesCount: listings.filter((l) => l.type === "service").length,
    totalViews: viewsRes.count ?? 0,
  };

  return ok({ analytics, users });
}
