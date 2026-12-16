"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { saveVisit } from "../actions/visit-actions";
import { idbOutbox, onOutboxChange } from "../offline/idb-outbox";
import { flushOutbox, type FlushResult, type PendingVisit } from "../offline/outbox";

// Una sola sincronización a la vez aunque varios componentes usen el hook.
let flushing = false;

/** Visitas en cola y sincronización automática (al abrir y al volver la señal). */
export function useOutbox({ autoSync = true }: { autoSync?: boolean } = {}) {
  const router = useRouter();
  const [pending, setPending] = useState<PendingVisit[]>([]);
  const [syncing, setSyncing] = useState(false);
  const [last, setLast] = useState<FlushResult | null>(null);

  const reload = useCallback(() => {
    idbOutbox
      .list()
      .then((items) => setPending(items.sort((a, b) => b.queuedAt.localeCompare(a.queuedAt))))
      .catch(() => setPending([]));
  }, []);

  const sync = useCallback(async () => {
    if (flushing) return;
    flushing = true;
    setSyncing(true);
    try {
      if ((await idbOutbox.list()).length === 0) return;
      const result = await flushOutbox(idbOutbox, (payload) => saveVisit(payload));
      setLast(result);
      if (result.sent > 0) router.refresh();
    } catch {
      // IndexedDB no disponible: no hay cola que subir.
    } finally {
      flushing = false;
      setSyncing(false);
      reload();
    }
  }, [reload, router]);

  useEffect(() => {
    queueMicrotask(reload);
    const off = onOutboxChange(reload);
    if (!autoSync) return off;
    if (navigator.onLine) queueMicrotask(() => void sync());
    const onOnline = () => void sync();
    window.addEventListener("online", onOnline);
    return () => {
      off();
      window.removeEventListener("online", onOnline);
    };
  }, [autoSync, reload, sync]);

  return { pending, syncing, last, sync };
}
