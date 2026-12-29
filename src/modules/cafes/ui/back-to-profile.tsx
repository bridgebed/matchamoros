"use client";

import { useRouter } from "next/navigation";
import { slideTo } from "@/shared/lib/view-transition";
import { BackLink } from "@/shared/ui/back-link";

/**
 * Regresa a la ficha pública desde la que se entró a editar. Usa el Atrás del navegador para no
 * dejar la edición en el historial: si no, "← Directorio" de la ficha volvería a abrirla.
 */
export function BackToProfile({ slug }: { slug: string }) {
  const router = useRouter();
  return (
    <BackLink
      href={`/c/${slug}`}
      label="Ficha pública"
      onClick={(event) => {
        if (window.history.length <= 1) return;
        event.preventDefault();
        slideTo("prev", () => router.back());
      }}
    />
  );
}
