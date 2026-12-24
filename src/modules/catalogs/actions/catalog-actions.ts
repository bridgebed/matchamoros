"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { invalidateDirectory } from "@/shared/lib/cache-tags";
import { isAdmin, runAction, validationError } from "@/shared/lib/actions";
import { RepositoryError, type ActionResult } from "@/shared/lib/errors";
import { getCatalogRepository } from "../data";
import type { CatalogRepository } from "../data/catalog-repository";
import {
  attributeInputSchema,
  CATALOG_KINDS,
  categoryInputSchema,
  dimensionInputSchema,
  happeningKindInputSchema,
  keySchema,
  moodInputSchema,
} from "../domain/catalogs";

/**
 * Valida, revisa que sea administrador y actualiza las pantallas.
 * RLS ya impide escribir a los demás, pero un `update` sin permiso no da error: solo no cambia nada.
 */
async function change<S extends z.ZodType>(
  schema: S,
  input: unknown,
  work: (repository: CatalogRepository, data: z.output<S>) => Promise<void>,
): Promise<ActionResult> {
  const parsed = schema.safeParse(input);
  if (!parsed.success) return validationError(parsed.error);
  return runAction(async () => {
    if (!(await isAdmin())) throw new RepositoryError("Solo un administrador puede cambiar los catálogos.");
    try {
      await work(await getCatalogRepository(), parsed.data);
    } finally {
      // También si falla a medias: que la pantalla muestre lo que sí quedó guardado.
      refresh();
      invalidateDirectory();
    }
    return { ok: true, data: undefined };
  });
}

export const saveAttribute = async (input: unknown) => change(attributeInputSchema, input, (r, data) => r.saveAttribute(data));
export const saveCategory = async (input: unknown) => change(categoryInputSchema, input, (r, data) => r.saveCategory(data));
export const saveHappeningKind = async (input: unknown) => change(happeningKindInputSchema, input, (r, data) => r.saveHappeningKind(data));
export const saveMood = async (input: unknown) => change(moodInputSchema, input, (r, data) => r.saveMood(data));
export const saveDimension = async (input: unknown) => change(dimensionInputSchema, input, (r, data) => r.saveDimension(data));

export const reorderCatalog = async (input: unknown) =>
  change(z.object({ kind: z.enum(CATALOG_KINDS), keys: z.array(keySchema).max(500) }), input, (r, { kind, keys }) => r.reorder(kind, keys));

export const deleteAttribute = async (key: unknown) => change(keySchema, key, (r, k) => r.removeAttribute(k));
export const deleteDimension = async (key: unknown) => change(keySchema, key, (r, k) => r.removeDimension(k));
export const deleteMood = async (key: unknown) => change(keySchema, key, (r, k) => r.removeMood(k));

const moveAndDeleteSchema = z.object({ key: keySchema, moveTo: keySchema.nullable() });
export const deleteHappeningKind = async (input: unknown) =>
  change(moveAndDeleteSchema, input, (r, { key, moveTo }) => r.removeHappeningKind(key, moveTo));
export const deleteCategory = async (input: unknown) =>
  change(moveAndDeleteSchema, input, (r, { key, moveTo }) => r.removeCategory(key, moveTo));
