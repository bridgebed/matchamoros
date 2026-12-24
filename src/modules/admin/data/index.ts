import "server-only";
import type { Weekday } from "@/modules/cafes/domain";
import { HAPPENING_COLUMNS, toHappening } from "@/modules/happenings/server";
import { CAFE_PHOTOS_BUCKET } from "@/modules/photos/domain";
import { toRepositoryError } from "@/shared/lib/errors";
import { createClient } from "@/shared/lib/supabase/server";
import type { AdminCafe } from "../domain/catalog";

const hhmm = (time: string) => time.slice(0, 5);

/** Todo el catálogo con la sesión de quien pregunta: RLS decide qué ve, y solo un administrador ve lo oculto. */
export async function loadAdminCatalog(): Promise<AdminCafe[]> {
  const db = await createClient();
  const [cafes, definitions, items, photos, happenings] = await Promise.all([
    db
      .from("cafes")
      .select(
        "id, slug, name, description, address, neighborhood, city, instagram, price_level, status, is_published, lat, lng, cafe_hours(weekday, opens_at, closes_at), cafe_attributes(attribute_key, value)",
      )
      .order("name"),
    db.from("attribute_definitions").select("key, label, type").order("sort_order"),
    db.from("menu_items").select("cafe_id"),
    db.from("photos").select("id, owner_id, storage_path").eq("owner_type", "cafe").order("sort_order").order("created_at"),
    db.from("happenings").select(`${HAPPENING_COLUMNS}, cafe_id`).eq("is_published", true).order("starts_on"),
  ]);
  const error = cafes.error ?? definitions.error ?? items.error ?? photos.error ?? happenings.error;
  if (error) throw toRepositoryError(error, "No se pudo cargar el panel");

  const withMenu = new Set((items.data ?? []).map((i) => i.cafe_id));
  return (cafes.data ?? []).map((c) => ({
    id: c.id,
    slug: c.slug,
    name: c.name,
    description: c.description,
    address: c.address,
    neighborhood: c.neighborhood,
    city: c.city,
    instagram: c.instagram,
    priceLevel: c.price_level,
    status: c.status,
    isPublished: c.is_published,
    hours: c.cafe_hours.map((h) => ({ weekday: h.weekday as Weekday, opensAt: hhmm(h.opens_at), closesAt: hhmm(h.closes_at) })),
    highlights: (definitions.data ?? [])
      .filter((d) => d.type === "boolean" && c.cafe_attributes.some((a) => a.attribute_key === d.key && a.value === true))
      .map((d) => d.label),
    hasMenu: withMenu.has(c.id),
    hasLocation: Boolean(c.lat && c.lng), // 0,0 es "no se supo", no un lugar
    photos: (photos.data ?? [])
      .filter((p) => p.owner_id === c.id)
      .map((p) => ({ id: p.id, url: db.storage.from(CAFE_PHOTOS_BUCKET).getPublicUrl(p.storage_path).data.publicUrl })),
    happenings: (happenings.data ?? []).filter((h) => h.cafe_id === c.id).map(toHappening),
  }));
}
