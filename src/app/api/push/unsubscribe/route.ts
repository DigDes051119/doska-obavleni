import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { badRequest, ok, serverError } from "@/lib/api/response";

export const dynamic = "force-dynamic";

const schema = z.object({
  endpoint: z.string().url().max(1000),
});

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return badRequest("Некорректный JSON");
  }

  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return badRequest("Некорректный endpoint");
  }

  const supabase = await createClient();
  const { error } = await supabase.rpc("push_remove_subscription", {
    p_endpoint: parsed.data.endpoint,
  });

  if (error) {
    console.error("[POST /api/push/unsubscribe]", error);
    return serverError("Не удалось отключить уведомления");
  }

  return ok({ removed: true });
}
