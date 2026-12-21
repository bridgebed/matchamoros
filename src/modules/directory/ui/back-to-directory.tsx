"use client";

import { useRouter } from "next/navigation";
import { useSyncExternalStore } from "react";
import { BackLink } from "@/shared/ui/back-link";
import { cameFromDirectory, directoryReturnUrl } from "./return-place";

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
          router.back();
        }
      }}
    />
  );
}
