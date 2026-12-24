"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { runAction, validationError } from "@/shared/lib/actions";
import type { ActionResult } from "@/shared/lib/errors";
import { getUserRepository } from "../data";

const inputSchema = z.object({ userId: z.uuid(), status: z.enum(["approved", "blocked"]) });

/** Da o quita el acceso al diario. Quitarlo no borra las visitas de la persona. */
export async function setUserAccess(userId: string, status: "approved" | "blocked"): Promise<ActionResult> {
  const parsed = inputSchema.safeParse({ userId, status });
  if (!parsed.success) return validationError(parsed.error);
  return runAction(async () => {
    await (await getUserRepository()).setAccess(parsed.data.userId, parsed.data.status);
    refresh();
    return { ok: true as const, data: undefined };
  });
}

/** Borra solicitudes pendientes, para limpiar basura. Quien se borró puede volver a solicitar. */
export async function deleteRequests(userIds: string[]): Promise<ActionResult<{ deleted: number }>> {
  const parsed = z.array(z.uuid()).min(1).max(100).safeParse(userIds);
  if (!parsed.success) return validationError(parsed.error);
  return runAction(async () => {
    const deleted = await (await getUserRepository()).deleteRequests(parsed.data);
    refresh();
    return { ok: true as const, data: { deleted } };
  });
}

const managerSchema = z.object({ cafeId: z.uuid("Elige una cafetería"), userId: z.uuid(), manages: z.boolean() });

/** Pone o quita a una persona como encargada de una cafetería. */
export async function setCafeManager(cafeId: string, userId: string, manages: boolean): Promise<ActionResult> {
  const parsed = managerSchema.safeParse({ cafeId, userId, manages });
  if (!parsed.success) return validationError(parsed.error);
  return runAction(async () => {
    await (await getUserRepository()).setManager(parsed.data.cafeId, parsed.data.userId, parsed.data.manages);
    refresh();
    return { ok: true as const, data: undefined };
  });
}
