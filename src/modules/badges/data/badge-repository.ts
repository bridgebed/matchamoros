import { isMissingTable, RepositoryError, toRepositoryError } from "@/shared/lib/errors";
import type { AppSupabaseClient } from "@/shared/lib/supabase/types";
import { badgeRuleSchema, storedLookSchema, type Badge, type BadgeAward, type BadgeInput } from "../domain/badges";

export const BADGES_BUCKET = "badges";
const SORT_STEP = 10;

export interface BadgeRepository {
  /** En su orden. El administrador recibe todas; los demás, las vigentes y las que ya ganaron. `null` si falta la migración. */
  list(): Promise<Badge[] | null>;
  /** Las que ganó quien tiene la sesión. */
  listAwards(): Promise<BadgeAward[]>;
  /** Guarda insignias ganadas; las que ya estaban no cambian. */
  addAwards(awards: readonly BadgeAward[]): Promise<void>;
  save(badge: BadgeInput): Promise<void>;
  reorder(ids: readonly string[]): Promise<void>;
  /** Solo si nadie la ha ganado. */
  remove(id: string): Promise<void>;
}

export class SupabaseBadgeRepository implements BadgeRepository {
  constructor(private readonly db: AppSupabaseClient) {}

  async list(): Promise<Badge[] | null> {
    const { data, error } = await this.db.from("badges").select("*").order("sort_order").order("created_at");
    if (error && isMissingTable(error)) {
      console.warn("Falta aplicar la migración de badges; el diario se muestra sin insignias.");
      return null;
    }
    if (error) throw toRepositoryError(error, "No se pudieron cargar las insignias");
    return data.flatMap((row) => {
      const rule = badgeRuleSchema.safeParse(row.rule);
      if (!rule.success) {
        console.warn(`La insignia ${row.id} tiene una regla que esta versión no conoce.`);
        return [];
      }
      return {
        id: row.id,
        name: row.name,
        hint: row.hint,
        rule: rule.data,
        look: storedLookSchema.parse(row.look),
        imagePath: row.image_path,
        imageUrl: row.image_path ? this.db.storage.from(BADGES_BUCKET).getPublicUrl(row.image_path).data.publicUrl : null,
        startsOn: row.starts_on,
        endsOn: row.ends_on,
        isActive: row.is_active,
      };
    });
  }

  async listAwards(): Promise<BadgeAward[]> {
    const { data, error } = await this.db.from("badge_awards").select("badge_id, visit_id, earned_on");
    if (error) throw toRepositoryError(error, "No se pudieron cargar tus insignias");
    return data.map((a) => ({ badgeId: a.badge_id, visitId: a.visit_id, earnedOn: a.earned_on }));
  }

  async addAwards(awards: readonly BadgeAward[]): Promise<void> {
    const { error } = await this.db.from("badge_awards").upsert(
      awards.map((a) => ({ badge_id: a.badgeId, visit_id: a.visitId, earned_on: a.earnedOn })),
      { onConflict: "user_id,badge_id", ignoreDuplicates: true },
    );
    if (error) throw toRepositoryError(error, "No se pudieron guardar tus insignias");
  }

  async save({ id, ...badge }: BadgeInput): Promise<void> {
    const context = "No se pudo guardar la insignia";
    const row = {
      name: badge.name,
      hint: badge.hint,
      rule: badge.rule,
      look: badge.look,
      image_path: badge.imagePath,
      starts_on: badge.startsOn,
      ends_on: badge.endsOn,
      is_active: badge.isActive,
    };
    if (id) {
      const { data, error } = await this.db.from("badges").update(row).eq("id", id).select("id");
      if (error) throw toRepositoryError(error, context);
      if (data.length === 0) throw new RepositoryError(`${context}: ya no existe.`);
      return;
    }
    const last = await this.db.from("badges").select("sort_order").order("sort_order", { ascending: false }).limit(1);
    if (last.error) throw toRepositoryError(last.error, context);
    const { error } = await this.db.from("badges").insert({ ...row, sort_order: (last.data[0]?.sort_order ?? 0) + SORT_STEP });
    if (error) throw toRepositoryError(error, context);
  }

  async reorder(ids: readonly string[]): Promise<void> {
    const results = await Promise.all(ids.map((id, i) => this.db.from("badges").update({ sort_order: (i + 1) * SORT_STEP }).eq("id", id)));
    for (const { error } of results) if (error) throw toRepositoryError(error, "No se pudo guardar el orden");
  }

  async remove(id: string): Promise<void> {
    const { error } = await this.db.from("badges").delete().eq("id", id);
    if (error?.code === "23503") throw new RepositoryError("Alguien ya la ganó, así que no se puede borrar. Mejor retírala.", error.code);
    if (error) throw toRepositoryError(error, "No se pudo borrar la insignia");
  }
}

/** Ilustraciones. Se usa desde el navegador: la imagen sube directo a Storage. */
export class BadgeImageStorage {
  constructor(private readonly db: AppSupabaseClient) {}

  async upload(image: Blob): Promise<string> {
    // Nombre nuevo cada vez: el anterior queda en la caché de quien ya lo vio.
    const path = `${crypto.randomUUID()}.${image.type === "image/webp" ? "webp" : "png"}`;
    const { error } = await this.db.storage
      .from(BADGES_BUCKET)
      .upload(path, image, { contentType: image.type, cacheControl: "31536000", upsert: false });
    if (error) throw toRepositoryError({ message: error.message }, "No se pudo subir la ilustración");
    return path;
  }

  /** Limpieza: si falla, solo queda un archivo suelto que nadie ve. */
  async remove(path: string): Promise<void> {
    await this.db.storage.from(BADGES_BUCKET).remove([path]);
  }
}
