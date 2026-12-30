export const DEFAULT_R2_BUCKET = "kido-images";
export const DEFAULT_R2_PUBLIC_URL = "https://img.kido-desk.com.kg";

const CF_API_BASE = "https://api.cloudflare.com/client/v4";
const DELETE_BATCH_SIZE = 500;

export const R2_PUBLIC_HOST = (() => {
  try {
    return new URL(process.env.R2_PUBLIC_URL || DEFAULT_R2_PUBLIC_URL).hostname;
  } catch {
    return "img.kido-desk.com.kg";
  }
})();

interface R2Config {
  accountId: string;
  token: string;
  bucket: string;
  publicUrl: string;
}

function getR2Config(): R2Config | null {
  const accountId = process.env.CLOUDFLARE_ACCOUNT_ID?.trim();
  const token = (
    process.env.R2_API_TOKEN || process.env.CLOUDFLARE_API_TOKEN
  )?.trim();
  const bucket = (process.env.R2_BUCKET_NAME || DEFAULT_R2_BUCKET).trim();
  const publicUrl = (
    process.env.R2_PUBLIC_URL || DEFAULT_R2_PUBLIC_URL
  )
    .trim()
    .replace(/\/+$/, "");

  if (!accountId || !token || !bucket) {
    return null;
  }

  return { accountId, token, bucket, publicUrl };
}

export function isR2Configured(): boolean {
  return getR2Config() !== null;
}

function encodeObjectKey(key: string): string {
  return key.split("/").map(encodeURIComponent).join("/");
}

/**
 * Uploads raw image bytes directly to Cloudflare R2 via the Cloudflare REST API.
 * Returns null if R2 is not configured or the upload fails (e.g. missing R2 token
 * permission), so callers can fall back seamlessly to Supabase Storage.
 */
export async function uploadToR2(
  key: string,
  bytes: Uint8Array,
  contentType: string
): Promise<{ publicUrl: string } | null> {
  const cfg = getR2Config();
  if (!cfg) return null;

  const url = `${CF_API_BASE}/accounts/${cfg.accountId}/r2/buckets/${encodeURIComponent(cfg.bucket)}/objects/${encodeObjectKey(key)}`;

  try {
    const body = new Blob([bytes as unknown as BlobPart], { type: contentType });
    const res = await fetch(url, {
      method: "PUT",
      headers: {
        Authorization: `Bearer ${cfg.token}`,
        "Content-Type": contentType,
        "Cache-Control": "public, max-age=31536000, immutable",
      },
      body,
      signal: AbortSignal.timeout(15000),
    });

    if (!res.ok) {
      console.warn("[storage/r2] upload failed:", res.status);
      return null;
    }

    return { publicUrl: `${cfg.publicUrl}/${key}` };
  } catch (err) {
    console.warn("[storage/r2] upload error:", err);
    return null;
  }
}

export function extractOwnR2Key(
  url: string | null | undefined,
  userId: string
): string | null {
  if (!url || !userId) return null;

  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return null;
  }

  if (parsed.protocol !== "https:" || parsed.hostname !== R2_PUBLIC_HOST) {
    return null;
  }

  let key: string;
  try {
    key = decodeURIComponent(parsed.pathname.replace(/^\/+/, ""));
  } catch {
    return null;
  }

  if (!key.startsWith(`${userId}/`) || key.includes("..")) {
    return null;
  }

  return key;
}

export async function deleteR2Keys(keys: string[]): Promise<void> {
  const cfg = getR2Config();
  const uniqueKeys = Array.from(new Set(keys.filter(Boolean)));
  if (!cfg || uniqueKeys.length === 0) return;

  const url = `${CF_API_BASE}/accounts/${cfg.accountId}/r2/buckets/${encodeURIComponent(cfg.bucket)}/objects`;

  for (let i = 0; i < uniqueKeys.length; i += DELETE_BATCH_SIZE) {
    const chunk = uniqueKeys.slice(i, i + DELETE_BATCH_SIZE);
    try {
      const res = await fetch(url, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${cfg.token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(chunk),
        signal: AbortSignal.timeout(15000),
      });
      if (!res.ok) {
        console.warn("[storage/r2] delete batch failed:", res.status);
      }
    } catch (err) {
      console.warn("[storage/r2] delete batch error:", err);
    }
  }
}

export async function deleteAllUserR2Files(userId: string): Promise<void> {
  const cfg = getR2Config();
  if (!cfg || !userId) return;

  const prefix = `${userId}/`;
  const url = `${CF_API_BASE}/accounts/${cfg.accountId}/r2/buckets/${encodeURIComponent(cfg.bucket)}/objects?prefix=${encodeURIComponent(prefix)}&per_page=1000`;

  try {
    const res = await fetch(url, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${cfg.token}`,
      },
      signal: AbortSignal.timeout(15000),
    });

    if (!res.ok) {
      console.warn("[storage/r2] list user files failed:", res.status);
      return;
    }

    const json = (await res.json()) as {
      result?: Array<{ key?: string }> | { objects?: Array<{ key?: string }> };
    };

    const items = Array.isArray(json.result)
      ? json.result
      : Array.isArray(json.result?.objects)
        ? json.result.objects
        : [];

    const keys = items
      .map((item) => item?.key)
      .filter((k): k is string => Boolean(k && k.startsWith(prefix)));

    if (keys.length > 0) {
      await deleteR2Keys(keys);
    }
  } catch (err) {
    console.warn("[storage/r2] deleteAllUserR2Files error:", err);
  }
}
