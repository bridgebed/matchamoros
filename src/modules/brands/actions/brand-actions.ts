"use server";

import { z } from "zod";
import { runCafeAction } from "@/shared/lib/actions";
import type { ActionResult } from "@/shared/lib/errors";
import { getBrandRepository } from "../data";

const linkSchema = z.object({ otherId: z.uuid(), brandName: z.string().trim().min(1).max(120) });

/** Liga dos sucursales. La base solo se lo permite al administrador. */
export async function linkBranch(cafeId: string, otherId: string, brandName: string): Promise<ActionResult> {
  return runCafeAction(cafeId, linkSchema, { otherId, brandName }, async (id, data) => {
    await (await getBrandRepository()).link(id, data.otherId, data.brandName);
    return { ok: true, data: undefined };
  });
}

/** Separa una sucursal de su marca; las demás siguen ligadas entre sí. */
export async function unlinkBranch(cafeId: string): Promise<ActionResult> {
  return runCafeAction(cafeId, z.undefined(), undefined, async (id) => {
    await (await getBrandRepository()).unlink(id);
    return { ok: true, data: undefined };
  });
}
