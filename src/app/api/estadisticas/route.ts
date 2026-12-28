import { z } from "zod";
import { CAFE_EVENTS, SEARCH_EVENTS } from "@/modules/stats/domain";
import { recordEvent, recordSearch } from "@/modules/stats/server";

const bodySchema = z.union([
  z.object({ cafeId: z.uuid(), event: z.enum(CAFE_EVENTS.map((e) => e.key)) }),
  z.object({ event: z.enum(SEARCH_EVENTS), term: z.string().min(1).max(80) }),
]);

const BOTS = /bot|crawl|spider|preview|headless/i;

/** Recibe los avisos de la ficha pública (`trackCafe`) y del buscador (`trackSearch`). Siempre responde igual: nadie espera el resultado. */
export async function POST(request: Request) {
  const body = bodySchema.safeParse(await request.json().catch(() => null));
  if (body.success && !BOTS.test(request.headers.get("user-agent") ?? "")) {
    if ("cafeId" in body.data) await recordEvent(body.data.cafeId, body.data.event);
    else await recordSearch(body.data.event, body.data.term);
  }
  return new Response(null, { status: 204 });
}
