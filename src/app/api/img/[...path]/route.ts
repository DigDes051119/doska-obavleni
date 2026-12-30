import { NextRequest, NextResponse } from "next/server";
import {
  LISTING_IMAGES_PREFIX,
  SUPABASE_STORAGE_HOST,
} from "@/lib/storage/cdn";

const SEGMENT_RE = /^[a-zA-Z0-9._-]+$/;
const IMMUTABLE_CACHE_CONTROL = "public, max-age=31536000, s-maxage=31536000, immutable";
const CDN_CACHE_CONTROL = "public, max-age=31536000, immutable";

function getEdgeCache(): Cache | null {
  try {
    if (typeof caches !== "undefined" && "default" in caches) {
      return (caches as unknown as { default: Cache }).default;
    }
  } catch {
    // Non-Cloudflare runtime or caches API unavailable
  }
  return null;
}

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ path: string[] }> }
) {
  const { path } = await context.params;

  if (!Array.isArray(path) || path.length < 1 || path.length > 4) {
    return NextResponse.json({ error: "Invalid image path" }, { status: 400 });
  }

  for (const segment of path) {
    if (
      !segment ||
      segment === "." ||
      segment === ".." ||
      !SEGMENT_RE.test(segment)
    ) {
      return NextResponse.json({ error: "Invalid path segment" }, { status: 400 });
    }
  }

  const cfCache = getEdgeCache();
  const cacheKey = new Request(request.url, { method: "GET" });

  if (cfCache) {
    try {
      const cached = await cfCache.match(cacheKey);
      if (cached) {
        const headers = new Headers(cached.headers);
        headers.set("X-Image-Cache", "HIT");
        return new Response(cached.body, {
          status: cached.status,
          statusText: cached.statusText,
          headers,
        });
      }
    } catch {
      // Proceed to origin fetch if cache lookup fails
    }
  }

  const encodedPath = path.map(encodeURIComponent).join("/");
  const upstreamUrl = `https://${SUPABASE_STORAGE_HOST}${LISTING_IMAGES_PREFIX}${encodedPath}`;

  let upstream: Response;
  try {
    upstream = await fetch(upstreamUrl, {
      signal: AbortSignal.timeout(10000),
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to fetch image" },
      { status: 502 }
    );
  }

  if (!upstream.ok) {
    const headers: Record<string, string> = {};
    if (upstream.status === 404) {
      headers["Cache-Control"] = "public, max-age=60";
    }
    return NextResponse.json(
      { error: "Image not found" },
      { status: upstream.status, headers }
    );
  }

  const contentType = upstream.headers.get("content-type") || "";
  if (!contentType.toLowerCase().startsWith("image/")) {
    return NextResponse.json(
      { error: "Unsupported media type" },
      { status: 415 }
    );
  }

  const buffer = await upstream.arrayBuffer();
  const response = new NextResponse(buffer, {
    status: 200,
    headers: {
      "Content-Type": contentType,
      "Cache-Control": IMMUTABLE_CACHE_CONTROL,
      "CDN-Cache-Control": CDN_CACHE_CONTROL,
      "Cloudflare-CDN-Cache-Control": CDN_CACHE_CONTROL,
      "X-Content-Type-Options": "nosniff",
      "Access-Control-Allow-Origin": "*",
      "X-Image-Cache": "MISS",
    },
  });

  if (cfCache) {
    try {
      await cfCache.put(cacheKey, response.clone());
    } catch {
      // Non-fatal: still return fetched image even if cache write fails
    }
  }

  return response;
}
