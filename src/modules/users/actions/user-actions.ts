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
