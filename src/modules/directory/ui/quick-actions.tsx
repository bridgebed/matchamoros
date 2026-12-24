"use client";

import type { ReactNode } from "react";
import { trackCafe } from "@/modules/stats";
import { GlobeIcon, InstagramIcon, PhoneIcon, ShareIcon } from "@/shared/ui/icons";
import { useNotify } from "@/shared/ui/toast";
import type { DirectoryCafe } from "../domain/types";

const actionClass = "flex min-w-16 flex-1 flex-col items-center gap-1.5 text-xs font-extrabold text-ink";

const Bubble = ({ children }: { children: ReactNode }) => (
  <span aria-hidden className="flex size-13 items-center justify-center rounded-2xl bg-card text-forest shadow-soft">
    {children}
  </span>
);

/** Atajos de contacto: solo salen los datos que la cafetería tiene; compartir, siempre. */
export function QuickActions({ cafe }: { cafe: Pick<DirectoryCafe, "id" | "name" | "slug" | "instagram" | "phone" | "website"> }) {
  const notify = useNotify();
  const contact = () => trackCafe(cafe.id, "contact");

  const share = async () => {
    // Sin parámetros: quien la abra no necesita saber que salió en el dado.
    const url = new URL(`/c/${cafe.slug}`, window.location.origin).href;
    try {
      if (navigator.share) await navigator.share({ title: cafe.name, url });
      else {
        await navigator.clipboard.writeText(url);
        notify("Enlace copiado");
      }
    } catch (error) {
      // Cerrar el menú de compartir también llega aquí, y no es un problema.
      if (!(error instanceof DOMException && error.name === "AbortError")) notify("No se pudo compartir");
    }
  };

  return (
    <nav aria-label="Atajos" className="flex gap-2">
      {cafe.instagram ? (
        <a onClick={contact} href={`https://instagram.com/${cafe.instagram}`} target="_blank" rel="noreferrer" className={actionClass}>
          <Bubble>
            <InstagramIcon />
          </Bubble>
          Instagram
        </a>
      ) : null}
      {cafe.phone ? (
        <a onClick={contact} href={`tel:${cafe.phone.replace(/[^\d+]/g, "")}`} className={actionClass}>
          <Bubble>
            <PhoneIcon />
          </Bubble>
          Llamar
        </a>
      ) : null}
      {cafe.website ? (
        <a onClick={contact} href={cafe.website} target="_blank" rel="noreferrer" className={actionClass}>
          <Bubble>
            <GlobeIcon />
          </Bubble>
          Sitio web
        </a>
      ) : null}
      <button type="button" onClick={share} className={actionClass}>
        <Bubble>
          <ShareIcon />
        </Bubble>
        Compartir
      </button>
    </nav>
  );
}
