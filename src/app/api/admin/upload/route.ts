import { NextRequest, NextResponse } from "next/server";
import { ADMIN_DB_SECRET, verifyAdminSessionCookie } from "@/lib/admin";
import { badRequest, ok, serverError, unauthorized } from "@/lib/api/response";
import { timingSafeEqualString } from "@/lib/security";
import { isR2Configured, uploadToR2 } from "@/lib/storage/r2";
import { uuidSchema } from "@/lib/validations/listing";

const MAX_FILE_SIZE = 5 * 1024 * 1024;
const MAX_FILES_PER_BATCH = 10;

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

async function isAuthorized(request: NextRequest): Promise<boolean> {
  if (await verifyAdminSessionCookie()) return true;
  if (!ADMIN_DB_SECRET) return false;
  const provided = request.headers.get("x-admin-secret") ?? "";
  return Boolean(provided) && timingSafeEqualString(provided, ADMIN_DB_SECRET);
}

export async function POST(request: NextRequest) {
  if (!(await isAuthorized(request))) {
    return unauthorized("Доступ запрещён");
  }

  if (!isR2Configured()) {
    return NextResponse.json(
      { error: "Cloudflare R2 не настроен" },
      { status: 503 }
    );
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return badRequest("Ожидается multipart/form-data");
  }

  const userIdRaw = String(formData.get("userId") ?? "").trim();
  if (!uuidSchema.safeParse(userIdRaw).success) {
    return badRequest("Некорректный userId");
  }

  const files = formData
    .getAll("files")
    .filter((f): f is File => f instanceof File);

  if (files.length === 0) {
    return badRequest("Файлы не выбраны");
  }
  if (files.length > MAX_FILES_PER_BATCH) {
    return badRequest(`Максимум ${MAX_FILES_PER_BATCH} файлов за один запрос`);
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
    const key = `${userIdRaw}/${crypto.randomUUID()}.${ext}`;
    const uploaded = await uploadToR2(key, bytes, detectedMime);
    if (!uploaded) {
      return serverError("Ошибка загрузки в Cloudflare R2");
    }
    urls.push(uploaded.publicUrl);
  }

  return ok({ urls }, 201);
}
