"use client";

import { createStore, del, get, set, values } from "idb-keyval";
import type { PendingVisit, VisitOutbox } from "./outbox";

const OUTBOX_CHANGED = "matchamoros:outbox";
let store: ReturnType<typeof createStore> | null = null;
const db = () => (store ??= createStore("matchamoros", "pending-visits"));

const notify = () => window.dispatchEvent(new Event(OUTBOX_CHANGED));

/** Cola en IndexedDB: sobrevive a cerrar la app o reiniciar el celular. */
export const idbOutbox: VisitOutbox = {
  list: () => values<PendingVisit>(db()),
  put: async (visit) => {
    await set(visit.id, visit, db());
    notify();
  },
  remove: async (id) => {
    if ((await get(id, db())) === undefined) return;
    await del(id, db());
    notify();
  },
};

export function onOutboxChange(listener: () => void) {
  window.addEventListener(OUTBOX_CHANGED, listener);
  return () => window.removeEventListener(OUTBOX_CHANGED, listener);
}
