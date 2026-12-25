"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getMenuRepository } from "@/modules/menu/server";
import { getPhotoRepository } from "@/modules/photos/server";
import { runAction, validationError } from "@/shared/lib/actions";
import { invalidateDirectory } from "@/shared/lib/cache-tags";
import type { ActionResult } from "@/shared/lib/errors";
import { getVisitRepository } from "../data";
import { visitInputSchema } from "../domain/schemas";

const idSchema = z.uuid();

/** Guarda la visita completa. Repetirla con el mismo id la actualiza, no la duplica. Con `isNew` abre su página con el festejo. */
export async function saveVisit(input: unknown, options: { isNew?: boolean } = {}): Promise<ActionResult<{ id: string }>> {
  const parsed = visitInputSchema.safeParse(input);
  if (!parsed.success) return validationError(parsed.error);

  const result = await runAction(async () => {
    const saved = await (await getVisitRepository()).save(parsed.data);
    invalidateDirectory(); // La calificación promedio es pública.
    refresh();
    return { ok: true as const, data: saved, message: "Visita guardada." };
  });
  if (result.ok && options.isNew) redirect(`/diario/visitas/${result.data.id}?nueva=1`);
  return result;
}

export async function deleteVisit(visitId: string): Promise<ActionResult> {
  const parsedId = idSchema.safeParse(visitId);
  if (!parsedId.success) return { ok: false, error: "Visita inválida." };

  const result = await runAction(async () => {
    // Primero las fotos: sin la visita ya nadie tendría permiso de borrarlas.
    const photos = await getPhotoRepository();
    const visitPhotos = await photos.listForOwner("visit", parsedId.data);
    for (const photo of visitPhotos) await photos.remove(photo);
    await (await getVisitRepository()).remove(parsedId.data);
    invalidateDirectory(); // Cambian la calificación promedio y las fotos publicadas.
    return { ok: true as const, data: undefined };
  });
  if (result.ok) redirect("/diario");
  return result;
}

export interface MenuOption {
  id: string;
  name: string;
}

/** Productos del menú de una cafetería, para elegir qué probaste. */
export async function loadMenuOptions(cafeId: string): Promise<ActionResult<MenuOption[]>> {
  const parsedId = idSchema.safeParse(cafeId);
  if (!parsedId.success) return { ok: true, data: [] };
  return runAction(async () => {
    const items = await (await getMenuRepository()).listByCafe(parsedId.data);
    return { ok: true as const, data: items.map((i) => ({ id: i.id, name: i.name })) };
  });
}
