import { z } from "zod";
import { CAFE_EVENTS } from "@/modules/stats/domain";
import { recordEvent } from "@/modules/stats/server";

const bodySchema = z.object({ cafeId: z.uuid(), event: z.enum(CAFE_EVENTS.map((e) => e.key)) });

const BOTS = /bot|crawl|spider|preview|headless/i;

/** Recibe los avisos de la ficha pública (`trackCafe`). Siempre responde igual: nadie espera el resultado. */
export async function POST(request: Request) {
  const body = bodySchema.safeParse(await request.json().catch(() => null));
  if (body.success && !BOTS.test(request.headers.get("user-agent") ?? "")) await recordEvent(body.data.cafeId, body.data.event);
  return new Response(null, { status: 204 });
}
