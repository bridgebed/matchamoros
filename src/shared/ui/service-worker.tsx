"use client";

import { useEffect } from "react";

const hasSession = () => /(^|;\s*)sb-[^=]+-auth-token(\.0)?=/.test(document.cookie);

/**
 * Registra el service worker (solo en producción). Con sesión, guarda de antemano
 * las páginas clave para usarlas sin señal; sin sesión, borra las páginas guardadas
 * para que tu diario no quede en el celular después de salir.
 */
export function ServiceWorker({ warmPaths }: { warmPaths: string[] }) {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker
      .register("/sw.js", { scope: "/" })
      .then(() => navigator.serviceWorker.ready)
      .then((registration) => {
        const message = hasSession()
          ? navigator.onLine
            ? { type: "warm", paths: warmPaths }
            : null
          : { type: "clear-pages" };
        if (message) registration.active?.postMessage(message);
      })
      .catch(() => {
        // Sin service worker la app sigue funcionando con señal.
      });
  }, [warmPaths]);
  return null;
}
