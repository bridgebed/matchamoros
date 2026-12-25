"use client";

import { useEffect } from "react";
import { BadgeArt, type BadgeView } from "@/modules/badges";
import { Stamp } from "./stamp";

/** Recién guardada: el sello cae en el pasaporte y salen las insignias que ganaste. */
export function VisitCelebration({ cafeId, cafeName, newStamp, badges }: { cafeId: string; cafeName: string; newStamp: boolean; badges: BadgeView[] }) {
  // Sin el parámetro, recargar no lo repite. Con `null`, Next también actualiza su dirección.
  useEffect(() => window.history.replaceState(null, "", window.location.pathname), []);
  return (
    <section role="status" className="flex flex-col items-center gap-3 rounded-3xl bg-leaf p-5 text-center">
      <span aria-hidden className="motion-safe:animate-stamp">
        <Stamp cafeId={cafeId} name={cafeName} />
      </span>
      <div>
        <p className="font-serif text-2xl font-semibold leading-tight">{newStamp ? "¡Sello nuevo!" : "¡Visita guardada!"}</p>
        <p>{newStamp ? `${cafeName} ya está en tu pasaporte.` : `Una página más en ${cafeName}.`}</p>
      </div>
      {badges.map((b) => (
        <p key={b.id} className="flex items-center gap-3 rounded-2xl bg-card px-4 py-3 text-left">
          <BadgeArt look={b.look} imageUrl={b.imageUrl} earned className="size-16" />
          <span>
            <span className="block text-sm">Ganaste una insignia</span>
            <span className="font-extrabold">{b.name}</span>
          </span>
        </p>
      ))}
    </section>
  );
}
