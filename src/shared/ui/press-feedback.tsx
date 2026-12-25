"use client";

import { useEffect } from "react";

/** Un toque que sigue moviéndose es un scroll: se espera un poco antes de hundir. */
const TOUCH_DELAY_MS = 50;
/** Un toque rápido dura menos de lo que alcanza a verse: se queda hundido al menos esto. */
const MIN_PRESS_MS = 140;

/**
 * Marca con `data-pressed` lo que se está tocando, para que se hunda (ver `active` en globals.css).
 * Con el dedo, `:active` no se activa o dura tan poco que no se alcanza a ver.
 */
export function PressFeedback() {
  useEffect(() => {
    let pressed: Element | null = null;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const release = () => {
      clearTimeout(timer);
      pressed?.removeAttribute("data-pressed");
      pressed = null;
    };
    const press = () => pressed?.setAttribute("data-pressed", "");

    function down(e: PointerEvent) {
      release();
      if (e.pointerType === "mouse" || !e.isPrimary || !(e.target instanceof Element)) return;
      pressed = e.target.closest("button:not(:disabled), a");
      timer = setTimeout(press, TOUCH_DELAY_MS);
    }
    function up() {
      if (!pressed) return;
      clearTimeout(timer);
      press();
      timer = setTimeout(release, MIN_PRESS_MS);
    }

    document.addEventListener("pointerdown", down, { passive: true });
    document.addEventListener("pointerup", up, { passive: true });
    document.addEventListener("pointercancel", release, { passive: true });
    return () => {
      release();
      document.removeEventListener("pointerdown", down);
      document.removeEventListener("pointerup", up);
      document.removeEventListener("pointercancel", release);
    };
  }, []);
  return null;
}
