import { NextResponse } from "next/server";

const ALLOWED_SITE_HOSTS = new Set([
  "kido-desk.com.kg",
  "www.kido-desk.com.kg",
  "admin.kido-desk.com.kg",
]);

const DEV_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]"]);

const ALLOWED_PUSH_EXACT_HOSTS = new Set([
  "fcm.googleapis.com",
  "android.googleapis.com",
]);

const ALLOWED_PUSH_SUFFIXES = [
  ".push.services.mozilla.com",
  ".notify.windows.com",
  ".push.apple.com",
  ".google.com",
];

/**
 * Constant-time string comparison (safe in both Edge/Cloudflare Workers and Node).
 * Compares UTF-8 byte arrays padded to equal length so neither prefix nor length
 * leaks timing side-channels.
 */
export function timingSafeEqualString(a: string, b: string): boolean {
  const enc = new TextEncoder();
  const ab = enc.encode(a);
  const bb = enc.encode(b);
  const maxLen = Math.max(ab.length, bb.length, 1);
  let diff = ab.length ^ bb.length;
  for (let i = 0; i < maxLen; i++) {
    diff |= (ab[i] ?? 0) ^ (bb[i] ?? 0);
  }
  return diff === 0;
}

export function escapeHtml(input: string | null | undefined): string {
  if (!input) return "";
  return input
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function getClientIp(request: Request): string {
  const cfIp = request.headers.get("cf-connecting-ip")?.trim();
  if (cfIp) return cfIp.slice(0, 64);

  const xff = request.headers.get("x-forwarded-for");
  if (xff) {
    const first = xff.split(",")[0]?.trim();
    if (first) return first.slice(0, 64);
  }

  return "unknown";
}

interface RateBucket {
  count: number;
  resetAt: number;
}

const MAX_RATE_BUCKETS = 5000;
const rateBuckets = new Map<string, RateBucket>();

function pruneRateBuckets(now: number): void {
  if (rateBuckets.size < MAX_RATE_BUCKETS) return;
  for (const [k, v] of rateBuckets) {
    if (now >= v.resetAt) {
      rateBuckets.delete(k);
    }
  }
  if (rateBuckets.size >= MAX_RATE_BUCKETS) {
    const excess = rateBuckets.size - Math.floor(MAX_RATE_BUCKETS * 0.75);
    let removed = 0;
    for (const k of rateBuckets.keys()) {
      rateBuckets.delete(k);
      removed++;
      if (removed >= excess) break;
    }
  }
}

export function checkRateLimit(
  key: string,
  limit: number,
  windowMs: number
): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();
  const existing = rateBuckets.get(key);

  if (!existing || now >= existing.resetAt) {
    pruneRateBuckets(now);
    rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, retryAfterSec: 0 };
  }

  if (existing.count >= limit) {
    const retryAfterSec = Math.max(1, Math.ceil((existing.resetAt - now) / 1000));
    return { allowed: false, retryAfterSec };
  }

  existing.count += 1;
  return { allowed: true, retryAfterSec: 0 };
}

export function rateLimitResponse(
  retryAfterSec: number,
  message = "Слишком много запросов. Попробуйте позже."
): NextResponse {
  return NextResponse.json(
    { error: message },
    {
      status: 429,
      headers: {
        "Retry-After": String(retryAfterSec),
      },
    }
  );
}

function stripPort(host: string): string {
  const trimmed = host.trim().toLowerCase();
  if (trimmed.startsWith("[")) {
    const end = trimmed.indexOf("]");
    return end !== -1 ? trimmed.slice(0, end + 1) : trimmed;
  }
  return trimmed.split(":")[0] ?? trimmed;
}

export function verifyCsrfOrigin(request: Request): boolean {
  const method = request.method.toUpperCase();
  if (method === "GET" || method === "HEAD" || method === "OPTIONS") {
    return true;
  }

  const secFetchSite = request.headers.get("sec-fetch-site")?.toLowerCase();
  if (secFetchSite === "cross-site") {
    return false;
  }

  const originHeader = request.headers.get("origin");
  const refererHeader = request.headers.get("referer");
  const sourceHeader = originHeader || refererHeader;

  if (!sourceHeader) {
    return false;
  }

  let sourceHost: string;
  try {
    const parsed = new URL(sourceHeader);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      return false;
    }
    sourceHost = stripPort(parsed.host);
  } catch {
    return false;
  }

  const reqHostHeader =
    request.headers.get("x-forwarded-host") || request.headers.get("host") || "";
  const reqHost = reqHostHeader ? stripPort(reqHostHeader) : "";

  if (reqHost && sourceHost === reqHost) {
    return true;
  }

  if (ALLOWED_SITE_HOSTS.has(sourceHost)) {
    return true;
  }

  if (process.env.NODE_ENV !== "production" && DEV_HOSTS.has(sourceHost)) {
    return true;
  }

  return false;
}

export function isAllowedPushEndpoint(rawUrl: string): boolean {
  if (!rawUrl || rawUrl.length > 1000) return false;
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return false;
  }

  if (
    parsed.protocol !== "https:" ||
    parsed.username !== "" ||
    parsed.password !== "" ||
    parsed.port !== ""
  ) {
    return false;
  }

  const host = parsed.hostname.toLowerCase();
  if (ALLOWED_PUSH_EXACT_HOSTS.has(host)) {
    return true;
  }

  return ALLOWED_PUSH_SUFFIXES.some(
    (suffix) => host.endsWith(suffix) && host.length > suffix.length
  );
}
