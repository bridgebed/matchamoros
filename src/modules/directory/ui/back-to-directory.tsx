"use client";

import { useRouter } from "next/navigation";
import { useSyncExternalStore } from "react";
import { findVisible } from "@/shared/lib/view-transition";
import { BackLink } from "@/shared/ui/back-link";
import { morphPhoto } from "./photo-morph";
import { cameFromDirectory, directoryReturnUrl, savedScroll } from "./return-place";

const subscribe = () => () => undefined;

/**
 * "← Directorio" de la ficha. Si llegaste desde el directorio usa el Atrás del navegador
 * (regresas con tus filtros y a la misma altura); si no, abre el directorio.
 */
export function BackToDirectory({ iconOnly = false }: { iconOnly?: boolean }) {
  const router = useRouter();
  const href = useSyncExternalStore(subscribe, directoryReturnUrl, () => "/directorio");
  return (
    <BackLink
      href={href}
      label="Directorio"
      iconOnly={iconOnly}
      onClick={(event) => {
        const slug = decodeURIComponent(window.location.pathname.split("/").pop() ?? "");
        if (cameFromDirectory(slug) && window.history.length > 1) {
          event.preventDefault();
          const y = savedScroll();
          // La portada regresa a la foto de su tarjeta, ya con la lista a la misma altura.
          morphPhoto(findVisible("[data-cafe-cover]"), () => router.back(), {
            findTarget: () => {
              const photo = findVisible(`[data-cafe="${CSS.escape(slug)}"] img`);
              if (photo) window.scrollTo(0, y);
              return photo;
            },
            fallback: "prev",
          });
        }
      }}
    />
  );
}
