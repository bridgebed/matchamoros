"use client";

import { useRef, type ComponentProps, type PointerEvent } from "react";
import { StampIcon } from "./card-art";
import { RewardTicket } from "./reward-ticket";

/** Parte del alto que hay que recorrer para cortarlo, y lo que se abre el talón justo antes. */
const TEAR_SHARE = 0.65;
const OPEN_DEG = 9;
/** Un golpecito de vibración por cada agujero de la perforación. */
const HOLE_PX = 12;

/** Vale que se corta pasando el dedo por la perforación, hacia arriba o hacia abajo. Debajo del talón espera una taza. */
export function TearTicket({ cut, onTear, ...ticket }: Omit<ComponentProps<typeof RewardTicket>, "cut"> & { cut: boolean; onTear: () => void }) {
  const holder = useRef<HTMLDivElement>(null);
  const drag = useRef<{ y: number; holes: number } | null>(null);

  /** Directo al estilo, para que siga al dedo sin volver a pintar. Al soltar los estilos, la clase de `cut` termina el movimiento. */
  function open(share: number) {
    const stub = holder.current?.querySelector<HTMLElement>("[data-stub]");
    if (!stub) return;
    stub.style.transitionDuration = "0s";
    stub.style.transformOrigin = share < 0 ? "0 0" : "";
    stub.style.rotate = `${share * OPEN_DEG}deg`;
  }

  function settle(torn: boolean, up = false) {
    drag.current = null;
    const stub = holder.current?.querySelector<HTMLElement>("[data-stub]");
    if (!stub) return;
    stub.style.transitionDuration = "";
    // Cortado de abajo hacia arriba, el talón cae para el otro lado.
    stub.style.rotate = torn && up ? "-17deg" : "";
    stub.style.translate = torn && up ? "1.75rem -1.5rem" : "";
    if (torn) onTear();
  }

  function move(e: PointerEvent<HTMLElement>) {
    if (!drag.current) return;
    const dy = e.clientY - drag.current.y;
    const share = dy / (e.currentTarget.offsetHeight * TEAR_SHARE);
    const holes = Math.floor(Math.abs(dy) / HOLE_PX);
    // En iPhone no existe `vibrate`.
    if (holes > drag.current.holes) navigator.vibrate?.(6);
    drag.current.holes = holes;
    if (Math.abs(share) >= 1) settle(true, share < 0);
    else open(share);
  }

  return (
    <div ref={holder} className="relative">
      <div aria-hidden className="absolute inset-y-0 right-0 grid w-[6.25rem] place-content-center justify-items-center text-bean motion-safe:animate-drop-in">
        <StampIcon stamp="cup" size={44} />
        <span className="font-hand text-2xl font-bold">¡Provecho!</span>
      </div>
      <RewardTicket {...ticket} cut={cut} />
      {cut ? null : (
        <button
          type="button"
          aria-label="Rasgar el vale"
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            drag.current = { y: e.clientY, holes: 0 };
          }}
          onPointerMove={move}
          onPointerUp={() => drag.current && settle(false)}
          onPointerCancel={() => drag.current && settle(false)}
          // Con teclado o lector de pantalla no hay dedo que pasar.
          onClick={(e) => e.detail === 0 && settle(true)}
          className="group absolute inset-y-0 right-[6.25rem] w-16 translate-x-1/2 cursor-grab touch-none rounded-xl focus-visible:outline-2 focus-visible:outline-forest"
        >
          <span aria-hidden className="absolute left-1/2 top-0 -ml-3 size-6 rounded-full border-2 border-paper bg-paper/60 opacity-0 shadow-soft group-active:hidden motion-safe:animate-tear-hint" />
        </button>
      )}
    </div>
  );
}
