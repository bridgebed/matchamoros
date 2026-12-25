/** Vigencia de un producto, en fechas locales "AAAA-MM-DD". Vacío = sin límite de ese lado. */
export interface Season {
  availableFrom: string | null;
  availableUntil: string | null;
}

/** Solo está en el menú por un tiempo. */
export const isSeasonal = (s: Season) => s.availableFrom !== null || s.availableUntil !== null;

/** ¿Se puede pedir en esa fecha? El primer y el último día cuentan. */
export const isInSeason = (s: Season, date: string) =>
  (s.availableFrom === null || s.availableFrom <= date) && (s.availableUntil === null || s.availableUntil >= date);
