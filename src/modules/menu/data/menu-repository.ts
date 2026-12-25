import type { MenuItemInput } from "../domain/schemas";

export interface MenuCategory {
  key: string;
  label: string;
  parentKey: string | null;
  sortOrder: number;
}

export interface MenuItemPrice {
  sizeLabel: string;
  priceMxn: number;
  validFrom: string;
}

export interface MenuItem {
  id: string;
  cafeId: string;
  categoryKey: string;
  name: string;
  description: string | null;
  tags: string[];
  isAvailable: boolean;
  availableFrom: string | null;
  availableUntil: string | null;
  prices: MenuItemPrice[];
}

export interface MenuReader {
  listCategories(): Promise<MenuCategory[]>;
  listByCafe(cafeId: string): Promise<MenuItem[]>;
}

export interface MenuWriter {
  /** Crea o actualiza los productos con sus precios: todos o ninguno. Devuelve los ids en el mismo orden. */
  save(cafeId: string, items: MenuItemInput[]): Promise<string[]>;
  remove(itemId: string): Promise<void>;
}

export type MenuRepository = MenuReader & MenuWriter;
