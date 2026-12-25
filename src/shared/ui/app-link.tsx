"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ComponentProps } from "react";
import { slideTo, type Slide } from "@/shared/lib/view-transition";

/**
 * Enlace entre pantallas de la app: la nueva entra deslizándose. Úsalo en vez de `next/link`.
 * `slide` dice de qué lado: "next" al avanzar, "prev" al regresar.
 */
export function AppLink({ href, slide = "next", ...props }: Omit<ComponentProps<typeof Link>, "href" | "onNavigate"> & { href: string; slide?: Slide }) {
  const router = useRouter();
  return (
    <Link
      {...props}
      href={href}
      onNavigate={(event) => {
        // A la misma pantalla no hay nada que animar.
        if (new URL(href, window.location.href).href === window.location.href) return;
        event.preventDefault();
        slideTo(slide, () => router.push(href));
      }}
    />
  );
}
