import { useRef, type PointerEvent, type RefObject } from "react";

const CLOSE_DISTANCE = 110;
/** px por milisegundo: un tirón rápido cierra aunque sea corto. */
const FLICK_SPEED = 0.5;
const MIN_FLICK = 20;

/** Arrastrar hacia abajo para cerrar una hoja en el celular. Se ponen en la parte de donde se jala (el encabezado). */
export function useDragToClose(sheetRef: RefObject<HTMLElement | null>, onClose: () => void) {
  const start = useRef<{ y: number; time: number } | null>(null);

  function finish(e: PointerEvent<HTMLElement>, cancelled: boolean) {
    const sheet = sheetRef.current;
    if (!start.current || !sheet) return;
    const distance = e.clientY - start.current.y;
    const speed = distance / Math.max(1, e.timeStamp - start.current.time);
    start.current = null;
    sheet.style.transition = "";
    if (!cancelled && (distance > CLOSE_DISTANCE || (speed > FLICK_SPEED && distance > MIN_FLICK))) onClose();
    else sheet.style.translate = "";
  }

  return {
    onPointerDown(e: PointerEvent<HTMLElement>) {
      if (e.pointerType === "mouse" || !e.isPrimary || (e.target instanceof Element && e.target.closest("button, a, input"))) return;
      start.current = { y: e.clientY, time: e.timeStamp };
      e.currentTarget.setPointerCapture(e.pointerId);
      if (sheetRef.current) sheetRef.current.style.transition = "none";
    },
    onPointerMove(e: PointerEvent<HTMLElement>) {
      if (start.current && sheetRef.current) sheetRef.current.style.translate = `0 ${Math.max(0, e.clientY - start.current.y)}px`;
    },
    onPointerUp: (e: PointerEvent<HTMLElement>) => finish(e, false),
    onPointerCancel: (e: PointerEvent<HTMLElement>) => finish(e, true),
  };
}
