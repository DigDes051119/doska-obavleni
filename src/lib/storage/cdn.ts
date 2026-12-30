export const SUPABASE_STORAGE_HOST = (() => {
  try {
    return new URL(
      process.env.NEXT_PUBLIC_SUPABASE_URL ||
        "https://jviuszguhthelxwvkzkd.supabase.co"
    ).hostname;
  } catch {
    return "jviuszguhthelxwvkzkd.supabase.co";
  }
})();

export const LISTING_IMAGES_PREFIX = "/storage/v1/object/public/listing-images/";

export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL || "https://kido-desk.com.kg"
).replace(/\/+$/, "");

/**
 * Rewrites public Supabase Storage `listing-images` URLs to our Cloudflare
 * CDN edge-cached proxy `/api/img/...` for rendering and OG metadata.
 * Non-Supabase URLs (e.g. R2 custom domain, Google avatars, local assets,
 * blob/data URLs) are returned unchanged.
 *
 * NOTE: Use only for display / metadata output — never overwrite canonical
 * DB URLs or form state with the returned path.
 */
export function toCdnImageUrl(
  url: string | null | undefined,
  options?: { absolute?: boolean }
): string {
  if (!url) return "";

  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return url;
  }

  if (
    parsed.protocol === "https:" &&
    parsed.hostname === SUPABASE_STORAGE_HOST &&
    parsed.pathname.startsWith(LISTING_IMAGES_PREFIX)
  ) {
    const relPath = parsed.pathname.slice(LISTING_IMAGES_PREFIX.length);
    if (relPath && !relPath.includes("..")) {
      return options?.absolute
        ? `${SITE_URL}/api/img/${relPath}`
        : `/api/img/${relPath}`;
    }
  }

  return url;
}

export function toCdnImageUrls(
  urls: Array<string | null | undefined> | null | undefined,
  options?: { absolute?: boolean }
): string[] {
  if (!Array.isArray(urls)) return [];
  return urls
    .map((u) => toCdnImageUrl(u, options))
    .filter((u): u is string => Boolean(u));
}
