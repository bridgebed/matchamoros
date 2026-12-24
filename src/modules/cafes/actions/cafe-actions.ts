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
import { attributesInputSchema, cafeInputSchema, hoursInputSchema, specialDaysInputSchema } from "../domain/schemas";

const idSchema = z.uuid();

function formToObject(formData: FormData) {
  const raw = Object.fromEntries(formData.entries());
  return { ...raw, isPublished: formData.get("isPublished") === "on" };
}

/** Crea o actualiza los datos generales de una cafetería. */
export async function saveCafe(_prev: ActionResult<{ id: string }> | null, formData: FormData) {
  const id = formData.get("id");
  const parsed = cafeInputSchema.safeParse(formToObject(formData));
  if (!parsed.success) return validationError(parsed.error);

  const result = await runAction<{ id: string }>(async () => {
    const repo = await getCafeRepository();
    if (typeof id === "string" && idSchema.safeParse(id).success) {
      await repo.update(id, parsed.data);
      refresh();
      invalidateDirectory();
      return { ok: true, data: { id }, message: "Datos guardados." };
    }
    const created = await repo.create(parsed.data);
    invalidateDirectory();
    return { ok: true, data: created };
  });

  if (result.ok && !id) redirect(`/diario/cafeterias/${result.data.id}?nueva=1`);
  return result;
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
    return { ok: true, data: undefined, message: "Atributos guardados." };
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
