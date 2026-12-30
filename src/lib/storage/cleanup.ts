import type { SupabaseClient } from "@supabase/supabase-js";
import {
  deleteAllUserR2Files,
  deleteR2Keys,
  extractOwnR2Key,
} from "@/lib/storage/r2";

const BUCKET = "listing-images";
const PUBLIC_PREFIX = `/storage/v1/object/public/${BUCKET}/`;
const BATCH_SIZE = 50;

const SUPABASE_HOST = (() => {
  try {
    return new URL(
      process.env.NEXT_PUBLIC_SUPABASE_URL ||
        "https://jviuszguhthelxwvkzkd.supabase.co"
    ).hostname;
  } catch {
    return "jviuszguhthelxwvkzkd.supabase.co";
  }
})();

export function extractOwnStoragePath(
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

  if (parsed.protocol !== "https:" || parsed.hostname !== SUPABASE_HOST) {
    return null;
  }

  if (!parsed.pathname.startsWith(PUBLIC_PREFIX)) {
    return null;
  }

  let objectKey: string;
  try {
    objectKey = decodeURIComponent(parsed.pathname.slice(PUBLIC_PREFIX.length));
  } catch {
    return null;
  }

  if (!objectKey.startsWith(`${userId}/`) || objectKey.includes("..")) {
    return null;
  }

  return objectKey;
}

async function removePathsInBatches(
  supabase: SupabaseClient,
  paths: string[]
): Promise<void> {
  const uniquePaths = Array.from(new Set(paths.filter(Boolean)));
  for (let i = 0; i < uniquePaths.length; i += BATCH_SIZE) {
    const chunk = uniquePaths.slice(i, i + BATCH_SIZE);
    const { error } = await supabase.storage.from(BUCKET).remove(chunk);
    if (error) {
      console.warn("[storage/cleanup] failed to remove batch:", error.message);
    }
  }
}

export async function removeOwnStorageUrls(
  supabase: SupabaseClient,
  userId: string,
  urls: Array<string | null | undefined>
): Promise<void> {
  try {
    const supabasePaths = urls
      .map((url) => extractOwnStoragePath(url, userId))
      .filter((p): p is string => Boolean(p));

    const r2Keys = urls
      .map((url) => extractOwnR2Key(url, userId))
      .filter((k): k is string => Boolean(k));

    const tasks: Promise<unknown>[] = [];
    if (supabasePaths.length > 0) {
      tasks.push(removePathsInBatches(supabase, supabasePaths));
    }
    if (r2Keys.length > 0) {
      tasks.push(deleteR2Keys(r2Keys));
    }
    if (tasks.length > 0) {
      await Promise.allSettled(tasks);
    }
  } catch (err) {
    console.warn("[storage/cleanup] removeOwnStorageUrls error:", err);
  }
}

export async function removeAllUserStorageFiles(
  supabase: SupabaseClient,
  userId: string
): Promise<void> {
  try {
    await Promise.allSettled([
      (async () => {
        const { data, error } = await supabase.storage
          .from(BUCKET)
          .list(userId, { limit: 1000 });

        if (error || !Array.isArray(data) || data.length === 0) {
          if (error) {
            console.warn(
              "[storage/cleanup] failed to list user files:",
              error.message
            );
          }
          return;
        }

        const paths = data
          .filter((item) => Boolean(item.name) && !item.name.endsWith("/"))
          .map((item) => `${userId}/${item.name}`);

        if (paths.length === 0) return;
        await removePathsInBatches(supabase, paths);
      })(),
      deleteAllUserR2Files(userId),
    ]);
  } catch (err) {
    console.warn("[storage/cleanup] removeAllUserStorageFiles error:", err);
  }
}
