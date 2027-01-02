import { NextResponse, type NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";
import { verifyCsrfOrigin } from "@/lib/security";

const MUTATION_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);

export async function middleware(request: NextRequest) {
  const host = request.headers.get("host") ?? "";
  const { pathname } = request.nextUrl;

  if (pathname.startsWith("/api/") && MUTATION_METHODS.has(request.method)) {
    const isTelegramWebhook = pathname === "/api/telegram/webhook";
    const isAuthorizedCronRun =
      pathname === "/api/funnel/run" &&
      (request.headers.has("x-cron-secret") ||
        request.headers.has("authorization"));
    const isAuthorizedAdminUpload =
      pathname === "/api/admin/upload" &&
      request.headers.has("x-admin-secret");

    if (
      !isTelegramWebhook &&
      !isAuthorizedCronRun &&
      !isAuthorizedAdminUpload &&
      !verifyCsrfOrigin(request)
    ) {
      return NextResponse.json(
        { error: "Запрос отклонён защитой CSRF" },
        { status: 403 }
      );
    }
  }

  if (host.startsWith("admin.") && pathname === "/") {
    const url = request.nextUrl.clone();
    url.pathname = "/admin";
    const response = NextResponse.rewrite(url);
    response.headers.set("X-Robots-Tag", "noindex, nofollow");
    return response;
  }

  const response = await updateSession(request);
  if (host.startsWith("admin.") || pathname.startsWith("/admin")) {
    response.headers.set("X-Robots-Tag", "noindex, nofollow");
  }
  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|api/img|favicon.ico|sitemap\\.xml|robots\\.txt|manifest\\.json|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
