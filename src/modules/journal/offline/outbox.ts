import type { ActionResult } from "@/shared/lib/errors";

/** Visita guardada en el celular mientras no había señal. */
export interface PendingVisit {
  id: string;
  /** Lo mismo que recibe la acción saveVisit. */
  payload: { id: string; cafeId: string; visitedAt: string } & Record<string, unknown>;
  cafeName: string;
  queuedAt: string;
  lastError: string | null;
}

/** Contrato de la cola (IndexedDB en el celular, memoria en pruebas). */
export interface VisitOutbox {
  list(): Promise<PendingVisit[]>;
  put(visit: PendingVisit): Promise<void>;
  remove(id: string): Promise<void>;
}

export type SendVisit = (payload: PendingVisit["payload"]) => Promise<ActionResult<{ id: string }>>;

export interface FlushResult {
  sent: number;
  failed: number;
  /** true si se cortó por falta de red: lo demás sigue en la cola. */
  offline: boolean;
}

/** Errores de red (fetch rechazado) frente a respuestas del servidor. */
export const isNetworkError = (error: unknown) =>
  error instanceof TypeError || (typeof navigator !== "undefined" && navigator.onLine === false);

/**
 * Sube las visitas pendientes en orden. Guardar es idempotente por id,
 * así que reintentar una visita que sí llegó no la duplica.
 */
export async function flushOutbox(outbox: VisitOutbox, send: SendVisit): Promise<FlushResult> {
  const pending = (await outbox.list()).sort((a, b) => a.queuedAt.localeCompare(b.queuedAt));
  const result: FlushResult = { sent: 0, failed: 0, offline: false };
  for (const visit of pending) {
    let response: Awaited<ReturnType<SendVisit>>;
    try {
      response = await send(visit.payload);
    } catch (error) {
      if (isNetworkError(error)) return { ...result, offline: true };
      response = { ok: false, error: "Algo salió mal al subirla." };
    }
    if (response.ok) {
      await outbox.remove(visit.id);
      result.sent++;
    } else {
      await outbox.put({ ...visit, lastError: response.error });
      result.failed++;
    }
  }
  return result;
}

/** Cola en memoria (pruebas). */
export function memoryOutbox(initial: PendingVisit[] = []): VisitOutbox {
  const items = new Map(initial.map((v) => [v.id, v]));
  return {
    list: async () => [...items.values()],
    put: async (v) => void items.set(v.id, v),
    remove: async (id) => void items.delete(id),
  };
}
