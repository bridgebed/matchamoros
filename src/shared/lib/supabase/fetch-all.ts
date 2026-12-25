interface Page<T, E> {
  data: T[] | null;
  error: E | null;
  count?: number | null;
}

/** El inicio de la página quedó después del final: borraron filas mientras se leía. */
const PAST_THE_END = "PGRST103";

/**
 * Lee todas las filas de una consulta, por páginas. Supabase entrega máximo 1,000 por
 * consulta y no avisa si cortó: úsala con las tablas que crecen (menú, precios, fotos).
 * La consulta necesita `{ count: "exact" }` y un orden que no empate (termina en el id);
 * sin eso, una fila puede repetirse o faltar entre dos páginas.
 */
export async function fetchAll<T, E extends { code?: string }>(
  page: (from: number, to: number) => PromiseLike<Page<T, E>>,
  pageSize = 1000,
): Promise<{ data: T[]; error: null } | { data: null; error: E }> {
  const rows: T[] = [];
  while (true) {
    const { data, error, count } = await page(rows.length, rows.length + pageSize - 1);
    if (error?.code === PAST_THE_END && rows.length > 0) return { data: rows, error: null };
    if (error) return { data: null, error };
    rows.push(...(data ?? []));
    // Se avanza por lo recibido, no por lo pedido: el tope del proyecto puede ser menor que la página.
    if (!data?.length || rows.length >= (count ?? 0)) return { data: rows, error: null };
  }
}
