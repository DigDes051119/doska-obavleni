import { NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { uuidSchema } from "@/lib/validations/listing";
import { badRequest, notFound, ok, serverError } from "@/lib/api/response";

export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ id: string }> };

export async function DELETE(request: NextRequest, context: RouteContext) {
  const { id } = await context.params;
  if (!uuidSchema.safeParse(id).success) {
    return notFound("Радар не найден");
  }

  const visitorId = request.nextUrl.searchParams.get("visitor_id")?.trim() || null;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user && (!visitorId || visitorId.length < 8)) {
    return badRequest("Не удалось определить устройство");
  }

  const { data, error } = await supabase.rpc("radar_delete", {
    p_id: id,
    p_visitor_id: visitorId,
    p_user_id: user?.id ?? null,
  });

  if (error) {
    console.error("[DELETE /api/radars/[id]]", error);
    return serverError("Не удалось удалить радар");
  }

  return ok({ deleted: Boolean(data) });
}
