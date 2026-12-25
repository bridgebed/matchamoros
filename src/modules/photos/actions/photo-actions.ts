"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { requireSession, runAction, validationError } from "@/shared/lib/actions";
import { invalidateDirectory } from "@/shared/lib/cache-tags";
import type { ActionResult } from "@/shared/lib/errors";
import { getPhotoRepository } from "../data";

/** Las fotos se suben desde el celular directo a Storage; esto avisa al directorio. */
export async function photosChanged(): Promise<void> {
  await requireSession();
  invalidateDirectory();
}

/** Publica en la ficha una foto compartida, o la descarta o la quita. */
export async function reviewPhoto(photoId: string, publish: boolean): Promise<ActionResult> {
  const parsed = z.object({ photoId: z.uuid(), publish: z.boolean() }).safeParse({ photoId, publish });
  if (!parsed.success) return validationError(parsed.error);
  return runAction(async () => {
    await (await getPhotoRepository()).review(parsed.data.photoId, parsed.data.publish);
    invalidateDirectory();
    refresh();
    return { ok: true as const, data: undefined };
  });
}
