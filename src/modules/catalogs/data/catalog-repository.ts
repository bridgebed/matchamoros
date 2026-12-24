import type { AttributeInput, CatalogKind, Catalogs, CategoryInput, DimensionInput, HappeningKindInput, MoodInput } from "../domain/catalogs";

export interface CatalogRepository {
  load(): Promise<Catalogs>;
  saveAttribute(input: AttributeInput): Promise<void>;
  saveCategory(input: CategoryInput): Promise<void>;
  saveDimension(input: DimensionInput): Promise<void>;
  saveHappeningKind(input: HappeningKindInput): Promise<void>;
  saveMood(input: MoodInput): Promise<void>;
  reorder(kind: CatalogKind, keys: string[]): Promise<void>;
  /** Borra la característica y la quita de las cafeterías que la tengan. */
  removeAttribute(key: string): Promise<void>;
  /** Si la categoría tiene productos, pasan antes a `moveTo`. */
  removeCategory(key: string, moveTo: string | null): Promise<void>;
  /** Los eventos de ese tipo pasan antes a `moveTo`. Siempre queda al menos un tipo. */
  removeHappeningKind(key: string, moveTo: string | null): Promise<void>;
  removeDimension(key: string): Promise<void>;
  removeMood(key: string): Promise<void>;
}
