"use server";

import { requireSession } from "@/shared/lib/actions";
import { invalidateDirectory } from "@/shared/lib/cache-tags";

/** Las fotos se suben desde el celular directo a Storage; esto avisa al directorio. */
export async function photosChanged(): Promise<void> {
  await requireSession();
  invalidateDirectory();
}
