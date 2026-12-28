import { loadBrands } from "@/modules/brands/server";
import { DEFAULT_BRANDING, limitToPlan } from "@/modules/cafe-style/domain";
import { loadBranding } from "@/modules/cafe-style/server";
import { loadSpecialDays } from "@/modules/cafes/server";
import { HAPPENING_COLUMNS, toHappening } from "@/modules/happenings/server";
import { loadCafeRatings } from "@/modules/journal/server";
import { CAFE_PHOTOS_BUCKET } from "@/modules/photos/domain";
import { isFeatured, planOf } from "@/modules/plans/domain";
import { loadPlans } from "@/modules/plans/server";
import { addDays, toHHMM } from "@/shared/lib/datetime";
import { toRepositoryError } from "@/shared/lib/errors";
import { fetchAll } from "@/shared/lib/supabase/fetch-all";
import type { AppSupabaseClient } from "@/shared/lib/supabase/types";
import type { Weekday } from "@/modules/cafes/domain";
import type { AttributeValue, DirectoryData } from "../domain/types";
import type { DirectoryReader } from "./directory-repository";


export class SupabaseDirectoryRepository implements DirectoryReader {
  constructor(private readonly db: AppSupabaseClient) {}

  async load(): Promise<DirectoryData> {
    // Con un día de margen: el caché dura horas y la fecha exacta se evalúa en el navegador.
    const yesterday = new Date(Date.now() - 86_400_000).toISOString().slice(0, 10);
    const [cafes, items, prices, photos, attributes, categories, happenings, specialDays, branding, plans, ratings, brands] = await Promise.all([
      this.db
        .from("cafes")
        .select(
          "id, slug, name, description, address, neighborhood, city, phone, instagram, website, price_level, status, lat, lng, cafe_hours(weekday, opens_at, closes_at), cafe_attributes(attribute_key, value)",
        )
        .eq("is_published", true)
        .neq("status", "closed")
        .order("name"),
      fetchAll((from, to) =>
        this.db
          .from("menu_items")
          .select("id, cafe_id, name, category_key, tags, available_from, available_until", { count: "exact" })
          .eq("is_available", true)
          .or(`available_until.is.null,available_until.gte.${yesterday}`)
          .order("sort_order")
          .order("id")
          .range(from, to),
      ),
      fetchAll((from, to) =>
        this.db
          .from("menu_item_current_prices")
          .select("menu_item_id, size_label, price_mxn", { count: "exact" })
          .order("id")
          .range(from, to),
      ),
      fetchAll((from, to) =>
        this.db
          .from("photos")
          // Con "*" sigue cargando si todavía no existe public_path.
          .select("*", { count: "exact" })
          // Las del catálogo y las de visitas que un administrador publicó en la ficha.
          .or("and(owner_type.eq.cafe,is_public.eq.true),and(owner_type.eq.visit,share_status.eq.published)")
          .order("sort_order")
          .order("created_at")
          .order("id")
          .range(from, to),
      ),
      this.db.from("attribute_definitions").select("key, label, attribute_group, type, icon, is_filterable").order("sort_order"),
      this.db.from("menu_categories").select("key, label, parent_key").order("sort_order"),
      fetchAll((from, to) =>
        this.db
          .from("happenings")
          .select(`${HAPPENING_COLUMNS}, cafe_id`, { count: "exact" })
          .eq("is_published", true)
          .or(`ends_on.is.null,ends_on.gte.${yesterday}`)
          .order("starts_on")
          .order("id")
          .range(from, to),
      ),
      // Dos días de margen: en Matamoros puede ser "ayer" en UTC, y el turno de anoche puede seguir abierto.
      loadSpecialDays(this.db, addDays(new Date().toISOString().slice(0, 10), -2)),
      loadBranding(this.db),
      loadPlans(this.db),
      loadCafeRatings(this.db),
      loadBrands(this.db),
    ]);

    for (const r of [cafes, items, prices, photos, attributes, categories, happenings]) {
      if (r.error) throw toRepositoryError(r.error, "No se pudo cargar el directorio");
    }

    const publicUrl = (path: string) => this.db.storage.from(CAFE_PHOTOS_BUCKET).getPublicUrl(path).data.publicUrl;

    return {
      cafes: (cafes.data ?? [])
        .filter((c) => c.lat !== null && c.lng !== null)
        .map((c) => ({
          id: c.id,
          slug: c.slug,
          name: c.name,
          description: c.description,
          address: c.address,
          neighborhood: c.neighborhood,
          city: c.city,
          phone: c.phone,
          instagram: c.instagram,
          website: c.website,
          priceLevel: c.price_level,
          status: c.status,
          lat: c.lat as number,
          lng: c.lng as number,
          hours: c.cafe_hours.map((h) => ({ weekday: h.weekday as Weekday, opensAt: toHHMM(h.opens_at), closesAt: toHHMM(h.closes_at) })),
          specialDays: specialDays.get(c.id) ?? [],
          attributes: Object.fromEntries(c.cafe_attributes.map((a) => [a.attribute_key, a.value as AttributeValue])),
          menu: (items.data ?? [])
            .filter((m) => m.cafe_id === c.id)
            .map((m) => ({
              name: m.name,
              categoryKey: m.category_key,
              tags: m.tags,
              availableFrom: m.available_from,
              availableUntil: m.available_until,
              prices: (prices.data ?? [])
                .filter((p) => p.menu_item_id === m.id)
                .map((p) => ({ sizeLabel: p.size_label ?? "", priceMxn: Number(p.price_mxn) }))
                .sort((a, b) => a.priceMxn - b.priceMxn),
            })),
          brandId: brands?.get(c.id)?.id ?? null,
          branding: limitToPlan(branding.get(c.id) ?? DEFAULT_BRANDING, planOf(plans, c.id)),
          featured: isFeatured(plans, c.id),
          photos: (photos.data ?? [])
            .filter((p) => (p.owner_type === "cafe" ? p.owner_id : p.cafe_id) === c.id)
            // Primero las del catálogo, para que la portada siga siendo la que eligió el administrador.
            .sort((a, b) => Number(a.owner_type === "visit") - Number(b.owner_type === "visit"))
            .map((p) => ({ url: publicUrl(p.public_path ?? p.storage_path), caption: p.caption })),
          happenings: (happenings.data ?? []).filter((h) => h.cafe_id === c.id).map(toHappening),
          rating: ratings.get(c.id) ?? null,
        })),
      attributes: (attributes.data ?? [])
        .filter((a) => a.is_filterable)
        .map((a) => ({ key: a.key, label: a.label, group: a.attribute_group, type: a.type, icon: a.icon })),
      categories: (categories.data ?? []).map((c) => ({ key: c.key, label: c.label, parentKey: c.parent_key })),
    };
  }
}
