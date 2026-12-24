import { toRepositoryError } from "@/shared/lib/errors";
import type { AppSupabaseClient } from "@/shared/lib/supabase/types";
import type { CafeRating } from "../domain/summary";

/** Función que aún no existe: el código se publicó antes de aplicar la migración. */
const MISSING_FUNCTION = ["42883", "PGRST202"];

/**
 * Calificación promedio pública por cafetería. La base solo entrega las que ya
 * calificaron suficientes personas. Si falta la migración devuelve vacío: el
 * directorio debe seguir funcionando sin calificaciones.
 */
export async function loadCafeRatings(db: AppSupabaseClient): Promise<Map<string, CafeRating>> {
  const { data, error } = await db.rpc("cafe_ratings");
  if (error && MISSING_FUNCTION.includes(error.code)) {
    console.warn("Falta aplicar la migración de cafe_ratings; el directorio se muestra sin calificaciones.");
    return new Map();
  }
  if (error) throw toRepositoryError(error, "No se pudieron cargar las calificaciones");
  return new Map(data.map((r) => [r.cafe_id, { average: Number(r.average), people: r.people }]));
}
