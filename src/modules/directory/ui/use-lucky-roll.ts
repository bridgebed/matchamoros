"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { prefersReducedMotion } from "@/shared/lib/motion";
import { slideTo } from "@/shared/lib/view-transition";

/** Lo que dura `animate-roll` (ver globals.css). */
const ROLL_MS = 600;

/** El dado gira y luego abre la ficha que tocó, que mientras tanto se va descargando. */
export function useLuckyRoll() {
  const router = useRouter();
  const [rolling, setRolling] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
      timer.current = null;
      setRolling(false);
    },
    [],
  );

  function rollTo(slug: string) {
    if (timer.current) return;
    const href = `/c/${slug}?suerte=1`;
    if (prefersReducedMotion()) return router.push(href);
    router.prefetch(href, { kind: "full" });
    setRolling(true);
    timer.current = setTimeout(() => {
      timer.current = null;
      setRolling(false);
      slideTo("next", () => router.push(href));
    }, ROLL_MS);
  }

  return { rolling, rollTo };
}
