import { NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { uuidSchema } from "@/lib/validations/listing";
import { badRequest, ok } from "@/lib/api/response";
import { checkRateLimit, getClientIp, rateLimitResponse } from "@/lib/security";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  if (!uuidSchema.safeParse(id).success) {
    return badRequest("Некорректный ID");
  }

  const ip = getClientIp(request);
  const perIpRl = checkRateLimit(`metric_ip:${ip}`, 45, 60 * 1000);
  if (!perIpRl.allowed) {
    return rateLimitResponse(perIpRl.retryAfterSec);
  }
  const perItemRl = checkRateLimit(`metric:${ip}:${id}`, 6, 60 * 1000);
  if (!perItemRl.allowed) {
    return ok({ tracked: false });
  }

  let metric = "view";
  try {
    const body = await request.json();
    if (body?.metric === "contact_click") metric = "contact_click";
  } catch {
    // default view
  }

  const supabase = await createClient();
  await supabase.rpc("increment_listing_metric", {
    p_listing_id: id,
    p_metric: metric,
  });

  return ok({ tracked: true });
}
