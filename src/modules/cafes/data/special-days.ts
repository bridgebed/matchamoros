import { isMissingTable, toRepositoryError } from "@/shared/lib/errors";
import { fetchAll } from "@/shared/lib/supabase/fetch-all";
import type { AppSupabaseClient } from "@/shared/lib/supabase/types";
import type { SpecialDay } from "../domain/hours";
import { specialDaysInputSchema, type SpecialDaysInput } from "../domain/schemas";

export type SpecialDaysByCafe = Map<string, SpecialDay[]>;

/**
 * Días especiales desde `from`, por cafetería. Si falta la migración devuelve vacío:
 * el directorio debe seguir funcionando con el horario semanal.
 */
export async function loadSpecialDays(db: AppSupabaseClient, from: string, cafeId?: string): Promise<SpecialDaysByCafe> {
  const { data, error } = await fetchAll((first, last) => {
    const query = db
      .from("cafe_special_days")
      .select("cafe_id, on_date, shifts, note", { count: "exact" })
      .gte("on_date", from)
      .order("on_date")
      .order("cafe_id")
      .range(first, last);
    return cafeId ? query.eq("cafe_id", cafeId) : query;
  });
  if (error && isMissingTable(error)) {
    console.warn("Falta aplicar la migración de cafe_special_days; se usa solo el horario semanal.");
    return new Map();
  }
  if (error) throw toRepositoryError(error, "No se pudieron cargar los días especiales");

  const byCafe: SpecialDaysByCafe = new Map();
  for (const row of data) {
    const shifts = row.shifts as ({ opens_at: string; closes_at: string } | null)[];
    const parsed = specialDaysInputSchema.safeParse([
      { date: row.on_date, ranges: shifts.map((s) => ({ opensAt: s?.opens_at, closesAt: s?.closes_at })), note: row.note },
    ]);
    // Una fila editada a mano y mal escrita no debe tirar todo el directorio.
    if (!parsed.success) {
      console.error(`Horario especial mal guardado: cafetería ${row.cafe_id}, ${row.on_date}`);
      continue;
    }
    byCafe.set(row.cafe_id, [...(byCafe.get(row.cafe_id) ?? []), ...parsed.data]);
  }
  return byCafe;
}

export async function replaceSpecialDays(db: AppSupabaseClient, cafeId: string, from: string, days: SpecialDaysInput): Promise<void> {
  const { error } = await db.rpc("replace_cafe_special_days", {
    p_cafe_id: cafeId,
    p_from: from,
    p_days: days.map((d) => ({
      on_date: d.date,
      shifts: d.ranges.map((r) => ({ opens_at: r.opensAt, closes_at: r.closesAt })),
      note: d.note,
    })),
  });
  if (error) throw toRepositoryError(error, "No se pudieron guardar los días especiales");
}
