"use client";

import { use, useMemo, useSyncExternalStore } from "react";
import { toLocalMoment, type LocalMoment } from "@/modules/cafes/domain";
import { APP_TIME_ZONE } from "@/shared/lib/config";

const MINUTE_MS = 60_000;

function subscribe(onChange: () => void) {
  const id = setInterval(onChange, 10_000);
  return () => clearInterval(id);
}
const currentMinute = () => Math.floor(Date.now() / MINUTE_MS);
const noMinute = () => null;

/**
 * La hora de Matamoros, al día mientras la página está abierta.
 * Al abrir la página desde cero se espera la hora del servidor, para que el HTML ya diga qué está
 * abierto. Al cambiar de pestaña se usa el reloj del celular, sin esperar al servidor.
 */
export function useNow(serverNow: Promise<LocalMoment>): LocalMoment {
  const minute = useSyncExternalStore(subscribe, currentMinute, noMinute);
  const local = useMemo(() => (minute === null ? null : toLocalMoment(new Date(minute * MINUTE_MS), APP_TIME_ZONE)), [minute]);
  return local ?? use(serverNow);
}
