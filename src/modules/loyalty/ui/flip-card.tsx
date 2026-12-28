"use client";

import { useEffectEvent, useLayoutEffect, useRef, useState, type PointerEvent, type ReactNode } from "react";
import { prefersReducedMotion } from "@/shared/lib/motion";
import { CardShadow, RubberStamp } from "./card-art";

/** Movimiento a partir del cual ya no es un toque, y el que basta para voltearla arrastrando. */
const DRAG_PX = 6;
const FLIP_PX = 80;
const GLIDE = "cubic-bezier(0.22, 1, 0.36, 1)";
/** Lo que tarda en bajar el sello, y la espera para que la pantalla termine de entrar. */
const DROP_MS = 430;
const START_MS = 500;
const NEXT_MS = 950;

/** Tarjeta que se ladea y se voltea con el dedo. Si hay sellos que el cliente no ha visto, los ve caer. */
export function FlipCard({
  label,
  cafeId,
  stamps,
  tint,
  front,
  back,
}: {
  label: string;
  cafeId: string;
  stamps: number;
  tint: string;
  front: ReactNode;
  back: ReactNode;
}) {
  const scene = useRef<HTMLDivElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const tool = useRef<HTMLSpanElement>(null);
  const turn = useRef(0);
  const drag = useRef<{ x: number; y: number; far: number } | null>(null);
  const entered = useRef(false);
  const [flipped, setFlipped] = useState(false);

  /** La posición va directo al estilo: con estado de React, cada movimiento del dedo volvería a pintar la tarjeta. */
  function pose(tiltY: number, tiltX: number, ms: number) {
    const element = card.current;
    if (!element) return;
    const transition = ms > 0 && !prefersReducedMotion() ? `transform ${ms}ms ${GLIDE}` : "none";
    element.style.transition = transition;
    element.style.transform = `rotateY(${turn.current + tiltY}deg) rotateX(${tiltX}deg)`;
    for (const gloss of element.querySelectorAll<HTMLElement>("[data-gloss]")) {
      gloss.style.transition = transition;
      gloss.style.transform = tiltY === 0 ? "" : `translateX(${100 + tiltY * 2}%)`;
    }
  }

  function flip(direction = 1) {
    turn.current += 180 * direction;
    setFlipped((f) => !f);
    pose(0, 0, 750);
  }

  function move(e: PointerEvent) {
    if (!drag.current) return;
    const dx = e.clientX - drag.current.x;
    const dy = e.clientY - drag.current.y;
    drag.current.far = Math.max(drag.current.far, Math.hypot(dx, dy));
    if (drag.current.far <= DRAG_PX) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    pose(dx * 0.55, Math.max(-14, Math.min(14, dy * -0.12)), 0);
  }

  function release(e: PointerEvent) {
    if (!drag.current) return;
    const dx = e.clientX - drag.current.x;
    const tapped = drag.current.far <= DRAG_PX;
    drag.current = null;
    if (tapped) flip();
    else if (Math.abs(dx) > FLIP_PX) flip(Math.sign(dx));
    else pose(0, 0, 600);
  }

  const showFront = useEffectEvent(() => flip());

  // Antes de pintar: así el sello nuevo no se alcanza a ver puesto.
  useLayoutEffect(() => {
    const start = entered.current ? 0 : START_MS;
    entered.current = true;
    const seen = swapSeenStamps(cafeId, stamps);
    if (seen === null || stamps <= seen || prefersReducedMotion()) return;
    if (!scene.current || !card.current || !tool.current) return;
    // Volteada, el sello caería sobre el reverso: mejor regresarla para que se vea puesto.
    if (turn.current % 360 !== 0) return showFront();
    const parts = { scene: scene.current, card: card.current, tool: tool.current };
    for (let i = 0; seen + i < stamps; i++) dropStamp(parts, seen + i + 1, start + i * NEXT_MS);
  }, [cafeId, stamps]);

  return (
    <div ref={scene} className="relative z-10 mx-auto w-full max-w-md perspective-[1100px]">
      <CardShadow />
      <div
        ref={card}
        role="button"
        tabIndex={0}
        aria-pressed={flipped}
        aria-label={`${label}. Voltear la tarjeta`}
        onPointerDown={(e) => {
          drag.current = { x: e.clientX, y: e.clientY, far: 0 };
        }}
        onPointerMove={move}
        onPointerUp={release}
        onPointerCancel={() => {
          drag.current = null;
          pose(0, 0, 600);
        }}
        onKeyDown={(e) => {
          if (e.key !== "Enter" && e.key !== " ") return;
          e.preventDefault();
          flip();
        }}
        className="relative grid aspect-[1.586] cursor-grab touch-pan-y select-none rounded-[15px] transform-3d focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-forest"
      >
        {front}
        {back}
      </div>
      <span ref={tool} aria-hidden className={`pointer-events-none absolute left-0 top-0 z-10 w-[74px] opacity-0 ${tint}`}>
        <RubberStamp className="w-full" />
      </span>
    </div>
  );
}

/** El sello baja, aprieta la tarjeta y deja la tinta. */
function dropStamp({ scene, card, tool }: Record<"scene" | "card" | "tool", HTMLElement>, number: number, delay: number) {
  const slot = card.querySelector<HTMLElement>(`[data-slot="${number}"]`);
  if (!slot) return;
  const from = scene.getBoundingClientRect();
  const to = slot.getBoundingClientRect();
  const x = to.left - from.left + to.width / 2;
  const y = to.top - from.top + to.height / 2;
  const at = (dy: number, rest: string) => `translate(${x}px, ${y + dy}px) translate(-50%, -86%) ${rest}`;
  const hit = delay + DROP_MS;

  slot.firstElementChild?.animate([{ opacity: 0 }, { opacity: 0 }], hit);
  tool.animate(
    [
      { transform: at(-120, "rotate(9deg)"), opacity: 0 },
      { transform: at(-54, "rotate(5deg)"), opacity: 1, offset: 0.45 },
      { transform: at(0, "rotate(0)"), opacity: 1 },
    ],
    { duration: DROP_MS, delay, easing: "cubic-bezier(0.5, 0, 0.8, 0.5)" },
  );
  tool.animate(
    [
      { transform: at(0, "scaleY(0.95)"), opacity: 1 },
      { transform: at(0, "scaleY(0.95)"), opacity: 1, offset: 0.3 },
      { transform: at(-110, "rotate(-7deg)"), opacity: 0 },
    ],
    { duration: 520, delay: hit, easing: "ease-in-out" },
  );
  card.animate([{ translate: "0 0", scale: 1 }, { translate: "0 4px", scale: 0.982 }, { translate: "0 0", scale: 1 }], {
    duration: 300,
    delay: hit,
    easing: "ease-out",
  });
  // En iPhone no existe `vibrate`.
  setTimeout(() => navigator.vibrate?.(28), hit);
}

/** Guarda cuántos sellos ya se vieron en este celular y devuelve los de antes; `null` si es la primera vez. */
function swapSeenStamps(cafeId: string, stamps: number): number | null {
  try {
    const key = `sellos-vistos:${cafeId}`;
    const seen = localStorage.getItem(key);
    localStorage.setItem(key, String(stamps));
    return seen === null ? null : Number(seen);
  } catch {
    return null; // sin almacenamiento solo se pierde la animación
  }
}
