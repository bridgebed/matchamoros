import type { AppSupabaseClient, Json, TablesInsert, TablesUpdate } from "@/shared/lib/supabase/types";
import { toLocalMoment, type Weekday } from "../domain/hours";
import type { AttributesInput, CafeInput, CafePatch, HoursInput, SpecialDaysInput } from "../domain/schemas";
import { slugify } from "../domain/slug";
import { APP_TIME_ZONE } from "@/shared/lib/config";
import { addDays } from "@/shared/lib/datetime";
import { RepositoryError, toRepositoryError } from "@/shared/lib/errors";
import type {
  AttributeDefinition,
  CafeDetail,
  CafeRepository,
  CafeSchedule,
  CafeSummary,
} from "./cafe-repository";
import { loadSpecialDays, replaceSpecialDays } from "./special-days";

const toPoint = (lat: number, lng: number) => `SRID=4326;POINT(${lng} ${lat})`;
const toHHMM = (time: string) => time.slice(0, 5);

const DUPLICATE_SLUG = "Ya hay una cafetería con ese nombre. Agrega algo que la distinga, como la colonia.";

function toRow(input: CafeInput): TablesInsert<"cafes"> {
  return {
    name: input.name,
    slug: input.slug,
    description: input.description,
    address: input.address,
    neighborhood: input.neighborhood,
    city: input.city,
    phone: input.phone,
    instagram: input.instagram,
    website: input.website,
    price_level: input.priceLevel,
    status: input.status,
    is_published: input.isPublished,
    location: toPoint(input.lat, input.lng),
  };
}

/** Lo que no viene en el cambio queda `undefined` y no se envía. */
function toPatchRow({ priceLevel, lat, lng, ...same }: CafePatch): TablesUpdate<"cafes"> {
  return { ...same, price_level: priceLevel, location: lat !== undefined && lng !== undefined ? toPoint(lat, lng) : undefined };
}

export class SupabaseCafeRepository implements CafeRepository {
  constructor(private readonly db: AppSupabaseClient) {}

  async listForAdmin(): Promise<CafeSummary[]> {
    const { data, error } = await this.db
      .from("cafes")
      .select("id, slug, name, neighborhood, status, is_published, lat, lng, updated_at")
      .order("name");
    if (error) throw toRepositoryError(error, "No se pudieron cargar las cafeterías");
    return data.map((c) => ({
      id: c.id,
      slug: c.slug,
      name: c.name,
      neighborhood: c.neighborhood,
      status: c.status,
      isPublished: c.is_published,
      lat: c.lat,
      lng: c.lng,
      updatedAt: c.updated_at,
    }));
  }

  async getById(id: string): Promise<CafeDetail | null> {
    const yesterday = addDays(toLocalMoment(new Date(), APP_TIME_ZONE).date, -1);
    const [{ data, error }, specialDays] = await Promise.all([
      this.db
        .from("cafes")
        .select("*, cafe_hours(weekday, opens_at, closes_at), cafe_attributes(attribute_key, value)")
        .eq("id", id)
        .maybeSingle(),
      loadSpecialDays(this.db, yesterday, id),
    ]);
    if (error) throw toRepositoryError(error, "No se pudo cargar la cafetería");
    if (!data) return null;

    return {
      id: data.id,
      name: data.name,
      slug: data.slug,
      description: data.description,
      address: data.address,
      neighborhood: data.neighborhood,
      city: data.city,
      phone: data.phone,
      instagram: data.instagram,
      website: data.website,
      priceLevel: data.price_level,
      status: data.status,
      isPublished: data.is_published,
      lat: data.lat,
      lng: data.lng,
      hours: data.cafe_hours
        .map((h) => ({
          weekday: h.weekday as Weekday,
          opensAt: toHHMM(h.opens_at),
          closesAt: toHHMM(h.closes_at),
        }))
        .sort((a, b) => a.weekday - b.weekday || a.opensAt.localeCompare(b.opensAt)),
      specialDays: specialDays.get(id) ?? [],
      attributes: Object.fromEntries(
        data.cafe_attributes.map((a) => [a.attribute_key, a.value as AttributesInput[string]]),
      ),
    };
  }

  async listAttributeDefinitions(): Promise<AttributeDefinition[]> {
    const { data, error } = await this.db
      .from("attribute_definitions")
      .select("*")
      .order("sort_order");
    if (error) throw toRepositoryError(error, "No se pudieron cargar los atributos");
    return data.map((d) => ({
      key: d.key,
      label: d.label,
      group: d.attribute_group,
      type: d.type,
      options: Array.isArray(d.options) ? d.options.map(String) : null,
      icon: d.icon,
      isFilterable: d.is_filterable,
      sortOrder: d.sort_order,
    }));
  }

  async listSchedules(): Promise<CafeSchedule[]> {
    const { data, error } = await this.db
      .from("cafes")
      .select("id, name, cafe_hours!inner(weekday, opens_at, closes_at)")
      .order("name");
    if (error) throw toRepositoryError(error, "No se pudieron cargar los horarios");
    return data.map((c) => ({
      id: c.id,
      name: c.name,
      hours: c.cafe_hours.map((h) => ({ weekday: h.weekday as Weekday, opensAt: toHHMM(h.opens_at), closesAt: toHHMM(h.closes_at) })),
    }));
  }

  async create(input: CafeInput): Promise<{ id: string }> {
    const { data, error } = await this.db.from("cafes").insert(toRow(input)).select("id").single();
    if (error?.code === "23505") throw new RepositoryError(DUPLICATE_SLUG, error.code);
    if (error) throw toRepositoryError(error, "No se pudo crear la cafetería");
    return data;
  }

  async createMany(inputs: CafeInput[]): Promise<number> {
    if (inputs.length === 0) return 0;
    const { error, count } = await this.db.from("cafes").insert(inputs.map(toRow), { count: "exact" });
    if (error?.code === "23505") throw new RepositoryError(DUPLICATE_SLUG, error.code);
    if (error) throw toRepositoryError(error, "No se pudieron importar las cafeterías");
    return count ?? inputs.length;
  }

  async update(id: string, patch: CafePatch): Promise<void> {
    if (patch.name !== undefined) {
      // Ya publicada, el enlace no cambia aunque cambie el nombre: puede estar compartido o impreso en un QR.
      const { error } = await this.db.from("cafes").update({ slug: slugify(patch.name) }).eq("id", id).eq("is_published", false);
      if (error?.code === "23505") throw new RepositoryError(DUPLICATE_SLUG, error.code);
      if (error) throw toRepositoryError(error, "No se pudo guardar la cafetería");
    }
    const { data, error } = await this.db.from("cafes").update(toPatchRow(patch)).eq("id", id).select("id");
    if (error) throw toRepositoryError(error, "No se pudo guardar la cafetería");
    // Sin permiso, RLS no da error: simplemente no cambia ninguna fila.
    if (data.length === 0) throw new RepositoryError("Ya no tienes permiso para editar esta cafetería.");
  }

  async setPublished(id: string, isPublished: boolean): Promise<void> {
    const { error } = await this.db.from("cafes").update({ is_published: isPublished }).eq("id", id);
    if (error) throw toRepositoryError(error, "No se pudo cambiar la visibilidad");
  }

  async replaceHours(id: string, hours: HoursInput): Promise<void> {
    const payload = hours.map((h) => ({ weekday: h.weekday, opens_at: h.opensAt, closes_at: h.closesAt }));
    const { error } = await this.db.rpc("replace_cafe_hours", { p_cafe_id: id, p_hours: payload });
    if (error) throw toRepositoryError(error, "No se pudieron guardar los horarios");
  }

  async replaceSpecialDays(id: string, from: string, days: SpecialDaysInput): Promise<void> {
    await replaceSpecialDays(this.db, id, from, days);
  }

  async replaceAttributes(id: string, attributes: AttributesInput): Promise<void> {
    const { error } = await this.db.rpc("replace_cafe_attributes", {
      p_cafe_id: id,
      p_attributes: attributes as Json,
    });
    if (error) throw toRepositoryError(error, "No se pudieron guardar los atributos");
  }
}
