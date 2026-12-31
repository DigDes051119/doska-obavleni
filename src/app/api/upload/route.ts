import { NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { badRequest, ok, serverError, unauthorized } from "@/lib/api/response";
import { getPlanConfig } from "@/lib/plans";
import { isR2Configured, uploadToR2 } from "@/lib/storage/r2";
import { checkRateLimit, rateLimitResponse } from "@/lib/security";

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB

function detectImageMime(
  bytes: Uint8Array
): "image/webp" | "image/jpeg" | "image/png" | null {
  if (
    bytes.length >= 12 &&
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return "image/webp";
  }
  if (
    bytes.length >= 3 &&
    bytes[0] === 0xff &&
    bytes[1] === 0xd8 &&
    bytes[2] === 0xff
  ) {
    return "image/jpeg";
  }
  if (
    bytes.length >= 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return "image/png";
  }
  return null;
}

const MIME_EXT: Record<"image/webp" | "image/jpeg" | "image/png", string> = {
  "image/webp": "webp",
  "image/jpeg": "jpg",
  "image/png": "png",
};

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return unauthorized();
  }

  const rl = checkRateLimit(`upload:${user.id}`, 20, 60 * 1000);
  if (!rl.allowed) {
    return rateLimitResponse(
      rl.retryAfterSec,
      "Слишком много загрузок фото. Подождите минуту."
    );
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return badRequest("Ожидается multipart/form-data");
  }

  const files = formData
    .getAll("files")
    .filter((f): f is File => f instanceof File);
  if (files.length === 0) {
    return badRequest("Файлы не выбраны");
  }

  const { data: profileRow } = await supabase
    .from("profiles")
    .select("plan")
    .eq("id", user.id)
    .maybeSingle();

  const plan = getPlanConfig(profileRow?.plan);
  if (files.length > plan.maxPhotos) {
    return badRequest(
      `На тарифе ${plan.name} можно загрузить максимум ${plan.maxPhotos} фотографий`
    );
  }

  const urls: string[] = [];

  for (const file of files) {
    if (file.size > MAX_FILE_SIZE) {
      return badRequest(`Файл ${file.name} превышает 5 МБ`);
    }

    const bytes = new Uint8Array(await file.arrayBuffer());
    const detectedMime = detectImageMime(bytes);
    if (!detectedMime) {
      return badRequest(
        "Файл повреждён или не является изображением (WebP/JPEG/PNG)"
      );
    }

    const ext = MIME_EXT[detectedMime];
    const path = `${user.id}/${crypto.randomUUID()}.${ext}`;

    if (isR2Configured()) {
      const r2Res = await uploadToR2(path, bytes, detectedMime);
      if (r2Res) {
        urls.push(r2Res.publicUrl);
        continue;
      }
    }

    const { error: uploadError } = await supabase.storage
      .from("listing-images")
      .upload(path, bytes, {
        contentType: detectedMime,
        cacheControl: "31536000",
        upsert: false,
      });

    if (uploadError) {
      console.error("[POST /api/upload] error:", uploadError);
      return serverError("Ошибка загрузки изображения");
    }

    const { data: publicUrlData } = supabase.storage
      .from("listing-images")
      .getPublicUrl(path);

    urls.push(publicUrlData.publicUrl);
  }

  return ok({ urls }, 201);
}
