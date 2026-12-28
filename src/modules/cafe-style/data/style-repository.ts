import { CAFE_PHOTOS_BUCKET } from "@/modules/photos/domain";
import { isMissingTable, toRepositoryError } from "@/shared/lib/errors";
import type { AppSupabaseClient } from "@/shared/lib/supabase/types";
import { cafeFolder, DEFAULT_STYLE, parseStyle, type CafeBranding, type CafeStyle } from "../domain/style";

export interface SavedStyle {
  style: CafeStyle;
  logoPath: string | null;
  logoUrl: string | null;
}

const logoUrl = (db: AppSupabaseClient, path: string | null) =>
  path ? db.storage.from(CAFE_PHOTOS_BUCKET).getPublicUrl(path).data.publicUrl : null;

/**
 * Estilo de las cafeterías visibles, por id. Si falta la migración devuelve vacío:
 * las fichas deben seguir funcionando con el estilo normal.
 */
export async function loadBranding(db: AppSupabaseClient): Promise<Map<string, CafeBranding>> {
  const { data, error } = await db.from("cafe_styles").select("cafe_id, style, logo_path");
  if (error && isMissingTable(error)) {
    console.warn("Falta aplicar la migración de cafe_styles; las fichas salen con el estilo normal.");
    return new Map();
  }
  if (error) throw toRepositoryError(error, "No se pudo cargar el estilo de las fichas");
  return new Map(data.map((r) => [r.cafe_id, { ...parseStyle(r.style), logoUrl: logoUrl(db, r.logo_path) }]));
}

export interface StyleRepository {
  /** Lo guardado, o el estilo normal si nunca se ha cambiado. */
  getByCafe(cafeId: string): Promise<SavedStyle>;
  save(cafeId: string, style: CafeStyle, logoPath: string | null): Promise<void>;
}

export class SupabaseStyleRepository implements StyleRepository {
  constructor(private readonly db: AppSupabaseClient) {}

  async getByCafe(cafeId: string): Promise<SavedStyle> {
    const { data, error } = await this.db.from("cafe_styles").select("style, logo_path").eq("cafe_id", cafeId).maybeSingle();
    if (error && !isMissingTable(error)) throw toRepositoryError(error, "No se pudo cargar el estilo");
    if (!data) return { style: { ...DEFAULT_STYLE }, logoPath: null, logoUrl: null };
    return { style: parseStyle(data.style), logoPath: data.logo_path, logoUrl: logoUrl(this.db, data.logo_path) };
  }

  async save(cafeId: string, style: CafeStyle, logoPath: string | null): Promise<void> {
    const { error } = await this.db.from("cafe_styles").upsert({ cafe_id: cafeId, style, logo_path: logoPath });
    if (error) throw toRepositoryError(error, "No se pudo guardar el estilo");
  }
}

/** Nombre nuevo cada vez: el anterior queda en la caché de quien ya lo vio. */
const newLogoPath = (cafeId: string, extension: string) => `${cafeFolder(cafeId)}logo-${crypto.randomUUID()}.${extension}`;

/** Archivos de logotipos. La imagen sube directo a Storage desde el navegador. */
export class LogoStorage {
  constructor(private readonly db: AppSupabaseClient) {}

  async upload(cafeId: string, image: Blob): Promise<string> {
    const path = newLogoPath(cafeId, image.type === "image/webp" ? "webp" : "jpg");
    const { error } = await this.db.storage
      .from(CAFE_PHOTOS_BUCKET)
      .upload(path, image, { contentType: image.type, cacheControl: "31536000", upsert: false });
    if (error) throw toRepositoryError({ message: error.message }, "No se pudo subir el logotipo");
    return path;
  }

  /** Copia el logotipo de otra cafetería a la carpeta de esta. */
  async copy(cafeId: string, from: string): Promise<string> {
    const path = newLogoPath(cafeId, from.split(".").at(-1) ?? "webp");
    const { error } = await this.db.storage.from(CAFE_PHOTOS_BUCKET).copy(from, path);
    if (error) throw toRepositoryError({ message: error.message }, "No se pudo copiar el logotipo");
    return path;
  }

  /** Limpieza: si falla, solo queda un archivo suelto que nadie ve. */
  async remove(path: string): Promise<void> {
    await this.db.storage.from(CAFE_PHOTOS_BUCKET).remove([path]);
  }
}
