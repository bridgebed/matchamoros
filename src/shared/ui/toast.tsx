"use client";

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { CheckIcon } from "./icons";

/** Aviso breve arriba de la barra inferior. Cada mensaje nuevo (aunque se repita) se muestra de nuevo. */
export function Toast({ message, onHide }: { message: { text: string; key: number } | null; onHide: () => void }) {
  const [fadedKey, setFadedKey] = useState<number | null>(null);
  const visible = message !== null && fadedKey !== message.key;

  useEffect(() => {
    if (!message) return;
    const hide = setTimeout(() => setFadedKey(message.key), 2800);
    const clear = setTimeout(onHide, 3100);
    return () => {
      clearTimeout(hide);
      clearTimeout(clear);
    };
  }, [message, onHide]);

  return (
    <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-28 z-40 flex justify-center px-5 lg:bottom-8">
      {message ? (
        <p
          key={message.key}
          className={`flex items-center gap-2 rounded-full bg-ink motion-safe:animate-pop-up px-5 py-3 font-bold text-paper shadow-[0_10px_24px_rgb(47_69_53/0.25)] transition-all duration-300 motion-reduce:transition-none ${
            visible ? "translate-y-0 opacity-100" : "translate-y-2 opacity-0"
          }`}
        >
          <CheckIcon size={18} />
          {message.text}
        </p>
      ) : null}
    </div>
  );
}

/** Estado del aviso: `show("Guardado")` lo dispara. */
export function useToast() {
  const [message, setMessage] = useState<{ text: string; key: number } | null>(null);
  const show = useCallback((text: string) => setMessage({ text, key: Date.now() }), []);
  const hide = useCallback(() => setMessage(null), []);
  return { message, show, hide };
}

const NotifyContext = createContext<(text: string) => void>(() => undefined);

/** Un solo aviso para toda la pantalla; cualquier hijo lo dispara con `useNotify()`. */
export function ToastProvider({ children }: { children: ReactNode }) {
  const toast = useToast();
  return (
    <NotifyContext value={toast.show}>
      {children}
      <Toast message={toast.message} onHide={toast.hide} />
    </NotifyContext>
  );
}

export const useNotify = () => useContext(NotifyContext);

/**
 * Muestra un aviso al llegar si la dirección trae `?<param>=1` (p. ej. recién creada)
 * y quita el parámetro para que no se repita al recargar.
 */
export function NotifyFromUrl({ param, message }: { param: string; message: string }) {
  const notify = useNotify();
  useEffect(() => {
    const url = new URL(window.location.href);
    if (url.searchParams.get(param) !== "1") return;
    notify(message);
    url.searchParams.delete(param);
    window.history.replaceState(window.history.state, "", url.pathname + url.search);
  }, [notify, param, message]);
  return null;
}
