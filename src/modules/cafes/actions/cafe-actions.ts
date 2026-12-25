"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { invalidateDirectory } from "@/shared/lib/cache-tags";
import { runAction, validationError } from "@/shared/lib/actions";
import type { ActionResult } from "@/shared/lib/errors";
import { APP_TIME_ZONE } from "@/shared/lib/config";
import { formatShortDate } from "@/shared/lib/datetime";
import { getCafeRepository } from "../data";
import { toLocalMoment } from "../domain/hours";
import { attributesInputSchema, cafeInputSchema, cafeSectionSchemas, hoursInputSchema, specialDaysInputSchema, type CafeSection } from "../domain/schemas";

const idSchema = z.uuid();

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
  const parsedId = idSchema.safeParse(cafeId);
  if (!parsedId.success || !Object.hasOwn(cafeSectionSchemas, section)) return { ok: false, error: "Cafetería inválida." };
  const parsed = cafeSectionSchemas[section].safeParse(Object.fromEntries(formData.entries()));
  if (!parsed.success) return validationError(parsed.error);

  return runAction(async () => {
    await (await getCafeRepository()).update(parsedId.data, parsed.data);
    refresh();
    invalidateDirectory();
    return { ok: true, data: undefined, message: "Datos guardados." };
  });
}

export async function saveCafeHours(cafeId: string, hours: unknown): Promise<ActionResult> {
  const parsedId = idSchema.safeParse(cafeId);
  const parsed = hoursInputSchema.safeParse(hours);
  if (!parsedId.success) return { ok: false, error: "Cafetería inválida." };
  if (!parsed.success) return validationError(parsed.error);

  return runAction(async () => {
    await (await getCafeRepository()).replaceHours(parsedId.data, parsed.data);
    refresh();
    invalidateDirectory();
    return { ok: true, data: undefined, message: "Horarios guardados." };
  });
}

/** Guarda los días especiales de hoy en adelante; los que ya pasaron quedan como estaban. */
export async function saveCafeSpecialDays(cafeId: string, days: unknown): Promise<ActionResult> {
  const parsedId = idSchema.safeParse(cafeId);
  const parsed = specialDaysInputSchema.safeParse(days);
  if (!parsedId.success) return { ok: false, error: "Cafetería inválida." };
  if (!parsed.success) return { ok: false, error: `${parsed.error.issues[0].message}.` };

  return runAction(async () => {
    const today = toLocalMoment(new Date(), APP_TIME_ZONE).date;
    const past = parsed.data.find((d) => d.date < today);
    if (past) return { ok: false, error: `El ${formatShortDate(past.date)} ya pasó. Cambia la fecha o quítala.` };
    await (await getCafeRepository()).replaceSpecialDays(parsedId.data, today, parsed.data);
    refresh();
    invalidateDirectory();
    return { ok: true, data: undefined, message: "Días especiales guardados." };
  });
}

export async function saveCafeAttributes(cafeId: string, attributes: unknown): Promise<ActionResult> {
  const parsedId = idSchema.safeParse(cafeId);
  const parsed = attributesInputSchema.safeParse(attributes);
  if (!parsedId.success) return { ok: false, error: "Cafetería inválida." };
  if (!parsed.success) return validationError(parsed.error);

  return runAction(async () => {
    await (await getCafeRepository()).replaceAttributes(parsedId.data, parsed.data);
    refresh();
    invalidateDirectory();
    return { ok: true, data: undefined, message: "Características guardadas." };
  });
}

/** Muestra u oculta la cafetería en el directorio público. */
export async function setCafePublished(cafeId: string, isPublished: boolean): Promise<ActionResult> {
  const parsedId = idSchema.safeParse(cafeId);
  if (!parsedId.success) return { ok: false, error: "Cafetería inválida." };

  return runAction(async () => {
    await (await getCafeRepository()).setPublished(parsedId.data, isPublished === true);
    refresh();
    invalidateDirectory();
    return {
      ok: true,
      data: undefined,
      message: isPublished ? "Ya aparece en el directorio." : "Quedó oculta del directorio.",
    };
  });
}
