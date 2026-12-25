"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { invalidateDirectory } from "@/shared/lib/cache-tags";
import { runAction, runCafeAction, validationError } from "@/shared/lib/actions";
import type { ActionResult } from "@/shared/lib/errors";
import { APP_TIME_ZONE } from "@/shared/lib/config";
import { formatShortDate } from "@/shared/lib/datetime";
import { getCafeRepository } from "../data";
import { toLocalMoment } from "../domain/hours";
import { attributesInputSchema, cafeInputSchema, cafeSectionSchemas, hoursInputSchema, specialDaysInputSchema, type CafeSection } from "../domain/schemas";

function formToObject(formData: FormData) {
  const raw = Object.fromEntries(formData.entries());
  return { ...raw, isPublished: formData.get("isPublished") === "on" };
}

/** Da de alta una cafetería y abre su ficha para seguir llenándola. */
export async function createCafe(formData: FormData) {
  const parsed = cafeInputSchema.safeParse(formToObject(formData));
  if (!parsed.success) return validationError(parsed.error);

  const result = await runAction<{ id: string }>(async () => {
    const created = await (await getCafeRepository()).create(parsed.data);
    invalidateDirectory();
    return { ok: true, data: created };
  });

  if (result.ok) redirect(`/diario/cafeterias/${result.data.id}?nueva=1`);
  return result;
}

/** Guarda una hoja de la ficha (datos básicos, ubicación o contacto) sin tocar las demás. */
export async function saveCafeSection(cafeId: string, section: CafeSection, formData: FormData): Promise<ActionResult> {
  if (!Object.hasOwn(cafeSectionSchemas, section)) return { ok: false, error: "Esa sección no existe." };
  return runCafeAction(cafeId, cafeSectionSchemas[section], Object.fromEntries(formData.entries()), async (id, data) => {
    await (await getCafeRepository()).update(id, data);
    return { ok: true, data: undefined, message: "Datos guardados." };
  });
}

export async function saveCafeHours(cafeId: string, hours: unknown): Promise<ActionResult> {
  return runCafeAction(cafeId, hoursInputSchema, hours, async (id, data) => {
    await (await getCafeRepository()).replaceHours(id, data);
    return { ok: true, data: undefined, message: "Horarios guardados." };
  });
}

/** Guarda los días especiales de hoy en adelante; los que ya pasaron quedan como estaban. */
export async function saveCafeSpecialDays(cafeId: string, days: unknown): Promise<ActionResult> {
  // Se valida adentro para decir cuál día está mal: este editor no marca campos.
  return runCafeAction(cafeId, z.unknown(), days, async (id, input) => {
    const parsed = specialDaysInputSchema.safeParse(input);
    if (!parsed.success) return { ok: false, error: `${parsed.error.issues[0].message}.` };
    const today = toLocalMoment(new Date(), APP_TIME_ZONE).date;
    const past = parsed.data.find((d) => d.date < today);
    if (past) return { ok: false, error: `El ${formatShortDate(past.date)} ya pasó. Cambia la fecha o quítala.` };
    await (await getCafeRepository()).replaceSpecialDays(id, today, parsed.data);
    return { ok: true, data: undefined, message: "Días especiales guardados." };
  });
}

export async function saveCafeAttributes(cafeId: string, attributes: unknown): Promise<ActionResult> {
  return runCafeAction(cafeId, attributesInputSchema, attributes, async (id, data) => {
    await (await getCafeRepository()).replaceAttributes(id, data);
    return { ok: true, data: undefined, message: "Características guardadas." };
  });
}

/** Muestra u oculta la cafetería en el directorio público. */
export async function setCafePublished(cafeId: string, isPublished: boolean): Promise<ActionResult> {
  return runCafeAction(cafeId, z.boolean(), isPublished, async (id, published) => {
    await (await getCafeRepository()).setPublished(id, published);
    return { ok: true, data: undefined, message: published ? "Ya aparece en el directorio." : "Quedó oculta del directorio." };
  });
}
