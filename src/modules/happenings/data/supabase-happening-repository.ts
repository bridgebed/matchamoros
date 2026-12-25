import { toHHMM } from "@/shared/lib/datetime";
import { toRepositoryError } from "@/shared/lib/errors";
import type { Database } from "@/shared/lib/supabase/database.types";
import type { AppSupabaseClient } from "@/shared/lib/supabase/types";
import type { Happening, HappeningColor, HappeningInput, HappeningKind, WhenMode } from "../domain/schemas";
import type { AdminHappening, HappeningRepository } from "./happening-repository";

type Tables = Database["public"]["Tables"];
type KindRow = Omit<Tables["happening_kinds"]["Row"], "sort_order">;
type Row = Pick<
  Tables["happenings"]["Row"],
  "id" | "title" | "description" | "starts_on" | "ends_on" | "weekdays" | "starts_at" | "ends_at" | "price_mxn" | "link"
> & { kind: KindRow };

export const HAPPENING_KIND_COLUMNS = "key, label, hint, icon, color, default_when, hook";

export const toHappeningKind = (r: KindRow): HappeningKind => ({
  key: r.key,
  label: r.label,
  hint: r.hint,
  icon: r.icon,
  color: r.color as HappeningColor,
  defaultWhen: r.default_when as WhenMode,
  hook: r.hook,
});

/** Fila de la base → Happening (también lo usa el directorio: DRY). */
export function toHappening(r: Row): Happening {
  return {
    id: r.id,
    kind: toHappeningKind(r.kind),
    title: r.title,
    description: r.description,
    startsOn: r.starts_on,
    endsOn: r.ends_on,
    weekdays: r.weekdays,
    startsAt: r.starts_at && toHHMM(r.starts_at),
    endsAt: r.ends_at && toHHMM(r.ends_at),
    priceMxn: r.price_mxn === null ? null : Number(r.price_mxn),
    link: r.link,
  };
}

export const HAPPENING_COLUMNS = `id, kind:happening_kinds(${HAPPENING_KIND_COLUMNS}), title, description, starts_on, ends_on, weekdays, starts_at, ends_at, price_mxn, link` as const;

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

  async listKinds(): Promise<HappeningKind[]> {
    const { data, error } = await this.db.from("happening_kinds").select(HAPPENING_KIND_COLUMNS).order("sort_order");
    if (error) throw toRepositoryError(error, "No se pudieron cargar los tipos de evento");
    return data.map(toHappeningKind);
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
