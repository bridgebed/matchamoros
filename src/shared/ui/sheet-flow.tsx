"use client";

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";

interface FlowState {
  openId: string | null;
  /** Hojas que se abren una tras otra. Vacío si se abrió una sola. */
  queue: readonly string[];
  /** Lo último que se guardó en el recorrido. */
  saved: string | null;
}

interface SheetFlowControls {
  openId: string | null;
  /** En qué paso va el recorrido, o `null` si se abrió una sola hoja. */
  step: { index: number; total: number; saved: string | null } | null;
  open: (id: string) => void;
  /** Abre estas hojas una tras otra, al guardar o saltar cada una. */
  start: (ids: readonly string[]) => void;
  /** Pasa a la hoja que sigue de `id`, o termina. */
  next: (id: string, saved?: string) => void;
  close: (id: string) => void;
}

const CLOSED: FlowState = { openId: null, queue: [], saved: null };
const SheetFlowContext = createContext<SheetFlowControls | null>(null);

/** Para abrir desde fuera los `SheetRow` con `id`. Sin `SheetFlow` arriba es `null`. */
export const useSheetFlow = () => useContext(SheetFlowContext);

/** Deja que otra parte de la pantalla abra un `SheetRow`, y recorrer varios de corrido. `initialId` abre uno al llegar. */
export function SheetFlow({ initialId = null, children }: { initialId?: string | null; children: ReactNode }) {
  const [state, setState] = useState<FlowState>({ ...CLOSED, openId: initialId });
  // Next conserva la pantalla al salir: si se vuelve a llegar con un enlace que pide una hoja, hay que abrirla otra vez.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- el efecto corre de nuevo cuando la pantalla reaparece
    if (initialId) setState({ ...CLOSED, openId: initialId });
  }, [initialId]);
  // Un guardado puede terminar cuando su hoja ya se cerró o se saltó: solo cuenta si sigue abierta.
  const live = useRef(state);
  useEffect(() => {
    live.current = state;
  }, [state]);

  const index = state.openId === null ? -1 : state.queue.indexOf(state.openId);
  const controls: SheetFlowControls = {
    openId: state.openId,
    step: index < 0 ? null : { index, total: state.queue.length, saved: state.saved },
    open: (id) => setState({ ...CLOSED, openId: id }),
    start: (ids) => setState(ids.length ? { openId: ids[0], queue: ids, saved: null } : CLOSED),
    next: (id, saved) => {
      const { openId, queue } = live.current;
      if (openId !== id) return;
      const following = queue[queue.indexOf(id) + 1];
      setState(queue.length && following ? { openId: following, queue, saved: saved ?? null } : CLOSED);
    },
    close: (id) => {
      if (live.current.openId === id) setState(CLOSED);
    },
  };
  return <SheetFlowContext value={controls}>{children}</SheetFlowContext>;
}
