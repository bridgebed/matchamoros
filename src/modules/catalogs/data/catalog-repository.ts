import type { AttributeInput, CatalogKind, Catalogs, CategoryInput, DimensionInput } from "../domain/catalogs";

export interface CatalogRepository {
  load(): Promise<Catalogs>;
  saveAttribute(input: AttributeInput): Promise<void>;
  saveCategory(input: CategoryInput): Promise<void>;
  saveDimension(input: DimensionInput): Promise<void>;
  reorder(kind: CatalogKind, keys: string[]): Promise<void>;
  /** Borra la característica y la quita de las cafeterías que la tengan. */
  removeAttribute(key: string): Promise<void>;
  /** Si la categoría tiene productos, pasan antes a `moveTo`. */
  removeCategory(key: string, moveTo: string | null): Promise<void>;
  removeDimension(key: string): Promise<void>;
}
