import "server-only";
import { revalidateTag } from "next/cache";

/** Etiquetas de caché compartidas entre módulos (quien escribe no depende de quien lee). */
export const CACHE_TAGS = {
  directory: "directory",
} as const;

/** El directorio público se actualiza en la siguiente visita (stale-while-revalidate). */
export function invalidateDirectory() {
  revalidateTag(CACHE_TAGS.directory, "max");
}
