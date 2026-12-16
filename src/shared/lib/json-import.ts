/**
 * Lee una lista pegada como JSON (por ejemplo, generada por un asistente).
 * Acepta un arreglo, un objeto con la lista en `key`, y tolera ```json alrededor.
 */
export function parseJsonList(text: string, key: string, max = 300): { rows: unknown[] } | { error: string } {
  const stripped = text.trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
  if (!stripped) return { error: "Pega el JSON." };
  let data: unknown;
  try {
    data = JSON.parse(stripped);
  } catch (e) {
    return { error: `No es un JSON válido: ${e instanceof Error ? e.message : "revisa el texto"}` };
  }
  const rows = Array.isArray(data) ? data : (data as Record<string, unknown> | null)?.[key];
  if (!Array.isArray(rows)) return { error: "Se esperaba una lista entre [ y ]." };
  if (rows.length > max) return { error: `Son demasiados de una vez (máximo ${max}).` };
  return { rows };
}
