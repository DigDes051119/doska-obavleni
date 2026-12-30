import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

const SUPABASE_HOST = new URL(
  process.env.NEXT_PUBLIC_SUPABASE_URL ||
    "https://jviuszguhthelxwvkzkd.supabase.co"
).hostname;

const R2_PUBLIC_HOST = (() => {
  const raw = process.env.R2_PUBLIC_URL || "https://img.kido-desk.com.kg";
  try {
    return new URL(raw).hostname;
  } catch {
    return "img.kido-desk.com.kg";
  }
})();

export async function GET(request: NextRequest) {
  const rawUrl = request.nextUrl.searchParams.get("url") ?? "";
  if (!rawUrl) {
    return NextResponse.json({ error: "Missing url" }, { status: 400 });
  }

  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return NextResponse.json({ error: "Invalid url" }, { status: 400 });
  }

  const isAllowedSupabase =
    parsed.hostname === SUPABASE_HOST &&
    parsed.pathname.startsWith("/storage/v1/object/public/listing-images/");
  const isAllowedR2 = Boolean(R2_PUBLIC_HOST && parsed.hostname === R2_PUBLIC_HOST);

  if (parsed.protocol !== "https:" || (!isAllowedSupabase && !isAllowedR2)) {
    return NextResponse.json({ error: "Forbidden host" }, { status: 403 });
  }

  try {
    const upstream = await fetch(parsed.toString(), {
      signal: AbortSignal.timeout(10000),
    });
    if (!upstream.ok) {
      return NextResponse.json(
        { error: "Upstream error" },
        { status: upstream.status }
      );
    }

    const contentType = upstream.headers.get("content-type") || "image/webp";
    const buffer = await upstream.arrayBuffer();

    return new NextResponse(buffer, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "public, max-age=31536000, s-maxage=31536000, immutable",
        "CDN-Cache-Control": "public, max-age=31536000, immutable",
        "Cloudflare-CDN-Cache-Control": "public, max-age=31536000, immutable",
        "Access-Control-Allow-Origin": "*",
      },
    });
  } catch {
    return NextResponse.json({ error: "Failed to fetch image" }, { status: 502 });
  }
}
