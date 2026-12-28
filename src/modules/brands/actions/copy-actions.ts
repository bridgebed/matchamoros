"use server";

import { z } from "zod";
import { copyBranding } from "@/modules/cafe-style/server";
import { getCafeRepository } from "@/modules/cafes/server";
import { planMenuCopy } from "@/modules/menu/domain";
import { getMenuRepository } from "@/modules/menu/server";
import { runCafeAction } from "@/shared/lib/actions";
import type { ActionResult } from "@/shared/lib/errors";
import { COPY_PARTS, describeCopy, type CopyPart } from "../domain/copy";

const partKeys = COPY_PARTS.map((p) => p.key) as [CopyPart, ...CopyPart[]];
const copySchema = z.object({ fromId: z.uuid(), parts: z.array(z.enum(partKeys)).min(1, "Elige qué copiar") });

/**
 * Copia a `cafeId` lo elegido de otra sucursal. Lo que la otra no tiene no borra lo de esta.
 * Si algo falla a medias se puede repetir: vuelve a dejar lo mismo.
 */
export async function copyFromBranch(cafeId: string, fromId: string, parts: CopyPart[]): Promise<ActionResult> {
  return runCafeAction(cafeId, copySchema, { fromId, parts }, async (id, data) => {
    if (data.fromId === id) return { ok: false, error: "Elige otra sucursal." };
    const wants = (part: CopyPart) => data.parts.includes(part);
    const cafes = await getCafeRepository();
    const source = await cafes.getById(data.fromId);
    if (!source) return { ok: false, error: "Esa sucursal ya no existe." };
    const copied: CopyPart[] = [];

    const description = wants("description") ? source.description : null;
    const instagram = wants("instagram") ? source.instagram : null;
    if (description || instagram) {
      await cafes.update(id, { description: description ?? undefined, instagram: instagram ?? undefined });
      if (description) copied.push("description");
      if (instagram) copied.push("instagram");
    }

    if (wants("menu") && (await copyMenu(data.fromId, id))) copied.push("menu");

    if (wants("logo") || wants("style")) {
      const branding = await copyBranding(data.fromId, id, { logo: wants("logo"), style: wants("style") });
      if (branding.logo) copied.push("logo");
      if (branding.style) copied.push("style");
    }

    const message = describeCopy(data.parts, copied);
    return message ? { ok: true, data: undefined, message } : { ok: false, error: `${source.name} no tiene capturado nada de eso.` };
  });
}

/** `false` si la otra no tiene menú. */
async function copyMenu(from: string, to: string): Promise<boolean> {
  const menu = await getMenuRepository();
  const [source, target] = await Promise.all([menu.listByCafe(from), menu.listByCafe(to)]);
  if (source.length === 0) return false;
  await menu.save(to, planMenuCopy(source, target));
  return true;
}
