import { HAPPENING_KIND_COLUMNS, toHappeningKind } from "@/modules/happenings/server";
import { RepositoryError, toRepositoryError } from "@/shared/lib/errors";
import type { AppSupabaseClient } from "@/shared/lib/supabase/types";
import {
  findSameLabel,
  newKey,
  orderedAttributes,
  orderedCategories,
  sortByKeys,
  type AttributeEntry,
  type AttributeInput,
  type CatalogKind,
  type Catalogs,
  type CategoryEntry,
  type CategoryInput,
  type DimensionEntry,
  type DimensionInput,
  type HappeningKindEntry,
  type HappeningKindInput,
  type MoodEntry,
  type MoodInput,
} from "../domain/catalogs";
import type { CatalogRepository } from "./catalog-repository";

const TABLES = {
  attributes: "attribute_definitions",
  categories: "menu_categories",
  happeningKinds: "happening_kinds",
  dimensions: "rating_dimensions",
  moods: "moods",
} as const;
const SORT_STEP = 10;

const keysOf = (items: readonly { key: string }[]) => items.map((i) => i.key);

function check(error: { code?: string; message: string } | null, context: string) {
  if (error?.code === "23503") throw new RepositoryError(`${context}: todavía se está usando.`, error.code);
  if (error) throw toRepositoryError(error, context);
}

function checkLabel(items: readonly { key: string; label: string }[], label: string, key: string | undefined, context: string) {
  const same = findSameLabel(items, label, key);
  if (same) throw new RepositoryError(`${context}: ya existe «${same.label}».`);
}

export class SupabaseCatalogRepository implements CatalogRepository {
  constructor(private readonly db: AppSupabaseClient) {}

  async load(): Promise<Catalogs> {
    const [attributes, categories, happeningKinds, dimensions, moods] = await Promise.all([
      this.attributes(),
      this.categories(),
      this.happeningKinds(),
      this.dimensions(),
      this.moods(),
    ]);
    return { attributes, categories, happeningKinds, dimensions, moods };
  }

  private async attributes(): Promise<AttributeEntry[]> {
    const { data, error } = await this.db.from("attribute_definitions").select("*, cafe_attributes(count)").order("sort_order").order("key");
    if (error) throw toRepositoryError(error, "No se pudieron cargar las características");
    return orderedAttributes(
      data.map((d) => ({
        key: d.key,
        label: d.label,
        uses: d.cafe_attributes[0]?.count ?? 0,
        group: d.attribute_group,
        type: d.type,
        options: Array.isArray(d.options) ? d.options.map(String) : [],
        icon: d.icon,
        isVisible: d.is_filterable,
      })),
    );
  }

  private async categories(): Promise<CategoryEntry[]> {
    const { data, error } = await this.db.from("menu_categories").select("*, menu_items(count)").order("sort_order").order("key");
    if (error) throw toRepositoryError(error, "No se pudieron cargar las categorías");
    return orderedCategories(
      data.map((c) => ({ key: c.key, label: c.label, uses: c.menu_items[0]?.count ?? 0, parentKey: c.parent_key })),
    );
  }

  private async happeningKinds(): Promise<HappeningKindEntry[]> {
    const { data, error } = await this.db
      .from("happening_kinds")
      .select(`${HAPPENING_KIND_COLUMNS}, happenings(count)`)
      .order("sort_order")
      .order("key");
    if (error) throw toRepositoryError(error, "No se pudieron cargar los tipos de evento");
    return data.map((k) => ({ ...toHappeningKind(k), uses: k.happenings[0]?.count ?? 0 }));
  }

  /** Igual que en los aspectos, `uses` cuenta solo tus visitas. */
  private async moods(): Promise<MoodEntry[]> {
    const { data, error } = await this.db.from("moods").select("key, label, emoji, visits(count)").order("sort_order").order("key");
    if (error) throw toRepositoryError(error, "No se pudieron cargar los estados de ánimo");
    return data.map((m) => ({ key: m.key, label: m.label, emoji: m.emoji, uses: m.visits[0]?.count ?? 0 }));
  }

  /** `uses` cuenta solo las visitas de quien pregunta: las de los demás son privadas. */
  private async dimensions(): Promise<DimensionEntry[]> {
    const { data, error } = await this.db.from("rating_dimensions").select("*, visit_ratings(count)").order("sort_order").order("key");
    if (error) throw toRepositoryError(error, "No se pudieron cargar los aspectos");
    return data.map((d) => ({ key: d.key, label: d.label, uses: d.visit_ratings[0]?.count ?? 0 }));
  }

  async saveAttribute({ key, ...input }: AttributeInput): Promise<void> {
    const context = "No se pudo guardar la característica";
    const all = await this.attributes();
    checkLabel(all, input.label, key, context);
    const row = {
      label: input.label,
      attribute_group: input.group,
      options: input.type === "enum" ? input.options : null,
      icon: input.icon,
      is_filterable: input.isVisible,
    };
    if (key) {
      const current = all.find((a) => a.key === key);
      if (!current) throw new RepositoryError(`${context}: ya no existe.`);
      if (current.type !== input.type) throw new RepositoryError(`${context}: el tipo no se puede cambiar.`);
      await this.checkRemovedOptions(current, input.options);
      const { error } = await this.db.from("attribute_definitions").update(row).eq("key", key);
      check(error, context);
    } else {
      const { error } = await this.db
        .from("attribute_definitions")
        .insert({ ...row, key: newKey(input.label, keysOf(all)), type: input.type, sort_order: (all.length + 1) * SORT_STEP });
      check(error, context);
    }
    await this.reorder("attributes", keysOf(await this.attributes()));
  }

  /** Quitar una opción que alguna cafetería tiene elegida la dejaría con un valor que ya no existe. */
  private async checkRemovedOptions(current: AttributeEntry, options: string[]): Promise<void> {
    const removed = current.options.filter((o) => !options.includes(o));
    if (removed.length === 0) return;
    const { data, error } = await this.db.from("cafe_attributes").select("value").eq("attribute_key", current.key);
    if (error) throw toRepositoryError(error, "No se pudieron revisar las opciones");
    for (const option of removed) {
      const uses = data.filter((a) => a.value === option).length;
      if (uses > 0) {
        throw new RepositoryError(
          `No puedes quitar ni renombrar «${option}»: la ${uses === 1 ? "usa 1 cafetería" : `usan ${uses} cafeterías`}. Cámbiala primero en su ficha.`,
        );
      }
    }
  }

  async saveCategory({ key, label, parentKey }: CategoryInput): Promise<void> {
    const context = "No se pudo guardar la categoría";
    const all = await this.categories();
    checkLabel(all, label, key, context);
    if (parentKey !== null && !all.some((c) => c.key === parentKey && c.parentKey === null)) {
      throw new RepositoryError(`${context}: ese grupo ya no existe.`);
    }
    if (key) {
      const current = all.find((c) => c.key === key);
      if (!current) throw new RepositoryError(`${context}: ya no existe.`);
      // Un grupo no se vuelve categoría ni al revés: sus categorías o productos quedarían sueltos.
      if ((current.parentKey === null) !== (parentKey === null)) throw new RepositoryError(`${context}: elige un grupo.`);
      const { error } = await this.db.from("menu_categories").update({ label, parent_key: parentKey }).eq("key", key);
      check(error, context);
    } else {
      const { error } = await this.db
        .from("menu_categories")
        .insert({ key: newKey(label, keysOf(all)), label, parent_key: parentKey, sort_order: (all.length + 1) * SORT_STEP });
      check(error, context);
    }
    await this.reorder("categories", keysOf(await this.categories()));
  }

  async saveDimension({ key, label }: DimensionInput): Promise<void> {
    const context = "No se pudo guardar el aspecto";
    const all = await this.dimensions();
    checkLabel(all, label, key, context);
    if (key) {
      const { error } = await this.db.from("rating_dimensions").update({ label }).eq("key", key);
      check(error, context);
      return;
    }
    const { error } = await this.db
      .from("rating_dimensions")
      .insert({ key: newKey(label, keysOf(all)), label, sort_order: (all.length + 1) * SORT_STEP });
    check(error, context);
    await this.reorder("dimensions", keysOf(await this.dimensions()));
  }

  async saveHappeningKind({ key, label, hint, icon, color, defaultWhen, hook }: HappeningKindInput): Promise<void> {
    const context = "No se pudo guardar el tipo";
    const all = await this.happeningKinds();
    checkLabel(all, label, key, context);
    const row = { label, hint, icon, color, default_when: defaultWhen, hook };
    const { error } = key
      ? await this.db.from("happening_kinds").update(row).eq("key", key)
      : await this.db.from("happening_kinds").insert({ ...row, key: newKey(label, keysOf(all)), sort_order: (all.length + 1) * SORT_STEP });
    check(error, context);
    if (!key) await this.reorder("happeningKinds", keysOf(await this.happeningKinds()));
  }

  async saveMood({ key, label, emoji }: MoodInput): Promise<void> {
    const context = "No se pudo guardar el estado de ánimo";
    const all = await this.moods();
    checkLabel(all, label, key, context);
    const { error } = key
      ? await this.db.from("moods").update({ label, emoji }).eq("key", key)
      : await this.db.from("moods").insert({ key: newKey(label, keysOf(all)), label, emoji, sort_order: (all.length + 1) * SORT_STEP });
    check(error, context);
    if (!key) await this.reorder("moods", keysOf(await this.moods()));
  }

  async reorder(kind: CatalogKind, keys: string[]): Promise<void> {
    const context = "No se pudo guardar el orden";
    const table = TABLES[kind];
    const { data, error } = await this.db.from(table).select("key, sort_order").order("sort_order").order("key");
    check(error, context);
    const changed = sortByKeys(data ?? [], keys)
      .map((row, i) => ({ ...row, next: (i + 1) * SORT_STEP }))
      .filter((row) => row.sort_order !== row.next);
    const results = await Promise.all(changed.map((row) => this.db.from(table).update({ sort_order: row.next }).eq("key", row.key)));
    for (const result of results) check(result.error, context);
  }

  async removeAttribute(key: string): Promise<void> {
    const context = "No se pudo borrar la característica";
    const marks = await this.db.from("cafe_attributes").delete().eq("attribute_key", key);
    check(marks.error, context);
    const { error } = await this.db.from("attribute_definitions").delete().eq("key", key);
    check(error, context);
  }

  async removeCategory(key: string, moveTo: string | null): Promise<void> {
    const context = "No se pudo borrar la categoría";
    if (moveTo !== null) {
      const all = await this.categories();
      if (moveTo === key || !all.some((c) => c.key === moveTo && c.parentKey !== null)) {
        throw new RepositoryError(`${context}: elige otra categoría para sus productos.`);
      }
      const moved = await this.db.from("menu_items").update({ category_key: moveTo }).eq("category_key", key);
      check(moved.error, context);
    }
    const { error } = await this.db.from("menu_categories").delete().eq("key", key);
    check(error, context);
  }

  async removeHappeningKind(key: string, moveTo: string | null): Promise<void> {
    const context = "No se pudo borrar el tipo";
    const others = (await this.happeningKinds()).filter((k) => k.key !== key);
    if (others.length === 0) throw new RepositoryError(`${context}: debe quedar al menos uno.`);
    if (moveTo !== null) {
      if (!others.some((k) => k.key === moveTo)) throw new RepositoryError(`${context}: elige otro tipo para sus eventos.`);
      const moved = await this.db.from("happenings").update({ kind: moveTo }).eq("kind", key);
      check(moved.error, context);
    }
    const { error } = await this.db.from("happening_kinds").delete().eq("key", key);
    check(error, context);
  }

  async removeMood(key: string): Promise<void> {
    const { error } = await this.db.from("moods").delete().eq("key", key);
    check(error, "No se pudo borrar el estado de ánimo");
  }

  async removeDimension(key: string): Promise<void> {
    const { error } = await this.db.from("rating_dimensions").delete().eq("key", key);
    check(error, "No se pudo borrar el aspecto");
  }
}
