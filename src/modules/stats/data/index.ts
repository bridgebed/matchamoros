import "server-only";
import { isMissingTable, toRepositoryError } from "@/shared/lib/errors";
import { createClient } from "@/shared/lib/supabase/server";
import type { SearchEvent } from "../domain/search-stats";
import { statsSince, type CafeEvent, type DailyStat } from "../domain/stats";

/** Estadísticas recientes de una cafetería; RLS decide quién las ve. `null` si falta la migración. */
export async function loadStats(cafeId: string, today: string): Promise<DailyStat[] | null> {
  const db = await createClient();
  const { data, error } = await db.from("cafe_stats").select("on_date, event, total").eq("cafe_id", cafeId).gte("on_date", statsSince(today));
  if (error && isMissingTable(error)) return null;
  if (error) throw toRepositoryError(error, "No se pudieron cargar las estadísticas");
  return data.map((r) => ({ date: r.on_date, event: r.event as CafeEvent, total: r.total }));
}

/** Suma uno. La base ignora al administrador, a la propia cafetería y a las cafeterías ocultas. */
export async function recordEvent(cafeId: string, event: CafeEvent): Promise<void> {
  const db = await createClient();
  const { error } = await db.rpc("track_cafe_event", { p_cafe_id: cafeId, p_event: event });
  // Contar nunca debe estorbarle a quien visita la ficha.
  if (error) console.warn("No se contó la visita:", error.message);
}

/** Suma uno a lo que se buscó o al filtro que se usó. La base ignora al administrador. */
export async function recordSearch(event: SearchEvent, term: string): Promise<void> {
  const db = await createClient();
  const { error } = await db.rpc("track_search", { p_event: event, p_term: term });
  // Contar nunca debe estorbarle a quien busca.
  if (error) console.warn("No se contó la búsqueda:", error.message);
}
