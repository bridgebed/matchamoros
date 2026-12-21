import { toRepositoryError } from "@/shared/lib/errors";
import type { Database } from "@/shared/lib/supabase/database.types";
import type { AppSupabaseClient } from "@/shared/lib/supabase/types";
import type { Happening, HappeningInput } from "../domain/schemas";
import type { AdminHappening, HappeningRepository } from "./happening-repository";

type Row = Database["public"]["Tables"]["happenings"]["Row"];
const hhmm = (t: string | null) => (t ? t.slice(0, 5) : null);

/** Fila de la base → Happening (también lo usa el directorio: DRY). */
export function toHappening(r: Pick<Row, "id" | "kind" | "title" | "description" | "starts_on" | "ends_on" | "weekdays" | "starts_at" | "ends_at" | "price_mxn" | "link">): Happening {
  return {
    id: r.id,
    kind: r.kind,
    title: r.title,
    description: r.description,
    startsOn: r.starts_on,
    endsOn: r.ends_on,
    weekdays: r.weekdays,
    startsAt: hhmm(r.starts_at),
    endsAt: hhmm(r.ends_at),
    priceMxn: r.price_mxn === null ? null : Number(r.price_mxn),
    link: r.link,
  };
}

export const HAPPENING_COLUMNS = "id, kind, title, description, starts_on, ends_on, weekdays, starts_at, ends_at, price_mxn, link";

export class SupabaseHappeningRepository implements HappeningRepository {
  constructor(private readonly db: AppSupabaseClient) {}

  async listByCafe(cafeId: string): Promise<AdminHappening[]> {
    const { data, error } = await this.db
      .from("happenings")
      .select(`${HAPPENING_COLUMNS}, cafe_id, is_published`)
      .eq("cafe_id", cafeId)
      .order("starts_on", { ascending: false });
    if (error) throw toRepositoryError(error, "No se pudieron cargar los eventos");
    return data.map((r) => ({ ...toHappening(r), cafeId: r.cafe_id, isPublished: r.is_published }));
  }

  async save(cafeId: string, input: HappeningInput): Promise<{ id: string }> {
    const row = {
      cafe_id: cafeId,
      kind: input.kind,
      title: input.title,
      description: input.description,
      starts_on: input.startsOn,
      ends_on: input.endsOn,
      weekdays: input.weekdays,
      starts_at: input.startsAt,
      ends_at: input.endsAt,
      price_mxn: input.priceMxn,
      link: input.link,
      is_published: input.isPublished,
    };
    const { data, error } = input.id
      ? await this.db.from("happenings").update(row).eq("id", input.id).eq("cafe_id", cafeId).select("id").single()
      : await this.db.from("happenings").insert(row).select("id").single();
    if (error) throw toRepositoryError(error, "No se pudo guardar");
    return { id: data.id };
  }

  async setPublished(id: string, isPublished: boolean): Promise<void> {
    const { error } = await this.db.from("happenings").update({ is_published: isPublished }).eq("id", id).select("id").single();
    if (error) throw toRepositoryError(error, "No se pudo cambiar la visibilidad");
  }

  async remove(id: string): Promise<void> {
    const { error } = await this.db.from("happenings").delete().eq("id", id);
    if (error) throw toRepositoryError(error, "No se pudo borrar");
  }
}
