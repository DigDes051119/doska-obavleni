import { NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { badRequest, ok, serverError, unauthorized } from "@/lib/api/response";

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB
const ALLOWED_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/heic",
]);

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return unauthorized();
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return badRequest("Ожидается multipart/form-data");
  }

  const files = formData.getAll("files").filter((f): f is File => f instanceof File);
  if (files.length === 0) {
    return badRequest("Файлы не выбраны");
  }
  if (files.length > 8) {
    return badRequest("Можно загрузить максимум 8 фотографий");
  }

  const urls: string[] = [];

  for (const file of files) {
    if (!ALLOWED_TYPES.has(file.type)) {
      return badRequest(`Неподдерживаемый формат файла: ${file.type}`);
    }
    if (file.size > MAX_FILE_SIZE) {
      return badRequest(`Файл ${file.name} превышает 5 МБ`);
    }

    const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
    const path = `${user.id}/${crypto.randomUUID()}.${ext}`;

    const { error: uploadError } = await supabase.storage
      .from("listing-images")
      .upload(path, file, {
        contentType: file.type,
        upsert: false,
      });

    if (uploadError) {
      return serverError(`Ошибка загрузки: ${uploadError.message}`);
    }

    const { data: publicUrlData } = supabase.storage
      .from("listing-images")
      .getPublicUrl(path);

    urls.push(publicUrlData.publicUrl);
  }

  return ok({ urls }, 201);
}
