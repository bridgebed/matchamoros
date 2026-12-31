"use server";

import { runAction } from "@/shared/lib/actions";
import type { ActionResult } from "@/shared/lib/errors";
import { findUrl, isShortMapLink } from "@/shared/lib/map-link";

const MAX_HOPS = 4;

/**
 * Enlace completo de uno corto de Google Maps, el que da "Compartir" en el celular. El navegador no puede
 * leer a dónde lleva; aquí se siguen sus redirecciones sin salir de los dominios cortos de Google.
 */
export async function resolveMapLink(text: string): Promise<ActionResult<string>> {
  return runAction<string>(async () => {
    let url = typeof text === "string" && text.length < 2000 ? findUrl(text) : null;
    for (let hop = 0; url && isShortMapLink(url) && hop < MAX_HOPS; hop++) {
      const response = await fetch(url, { redirect: "manual", signal: AbortSignal.timeout(5000) }).catch(() => null);
      if (!response) return { ok: false, error: "No se pudo abrir el enlace. Revisa tu conexión e intenta de nuevo." };
      const next = response.headers.get("location");
      url = next && URL.canParse(next, url) ? new URL(next, url) : null;
    }
    return url && !isShortMapLink(url) ? { ok: true, data: url.href } : { ok: false, error: "Ese enlace no abre un lugar de Google Maps." };
  });
}
