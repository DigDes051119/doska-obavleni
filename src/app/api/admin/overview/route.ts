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
    supabase.from("listings").select("id, type, status"),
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
