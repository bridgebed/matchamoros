"use client";

import { useState } from "react";
import { AppLink } from "@/shared/ui/app-link";
import { Button } from "@/shared/ui/form";
import { ChevronIcon } from "@/shared/ui/icons";
import { Sheet } from "@/shared/ui/sheet";
import type { Visit } from "../data/visit-repository";
import { passportStamps } from "../domain/summary";
import { CafeJournal } from "./cafe-journal";
import { Stamp } from "./stamp";

const SHOWN = 9;

/** Una cafetería publicada: con ella se cuenta el avance y se propone el siguiente sello. */
export interface PassportCafe {
  id: string;
  slug: string;
  name: string;
}

/** Pasaporte del diario: un sello por cafetería visitada. Tocarlo abre tu historial ahí. */
export function Passport({ visits, cafes, suggestion }: { visits: Visit[]; cafes: PassportCafe[]; suggestion: PassportCafe | null }) {
  const stamps = passportStamps(visits);
  const [all, setAll] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  // El sello elegido se conserva al cerrar, para que la hoja baje con su contenido.
  const [isOpen, setIsOpen] = useState(false);
  const shown = all ? stamps : stamps.slice(0, SHOWN);
  const empty = shown.length < 3 ? 3 - shown.length : (3 - (shown.length % 3)) % 3;
  // Una visitada puede estar oculta o ya no existir en el directorio: también cuenta.
  const total = new Set([...cafes.map((c) => c.id), ...stamps.map((s) => s.cafeId)]).size;
  const open = stamps.find((s) => s.cafeId === openId);

  return (
    <section aria-labelledby="pasaporte" className="flex flex-col gap-4 rounded-3xl bg-card p-5 shadow-soft">
      <div>
        <div className="flex items-baseline justify-between gap-3">
          <h2 id="pasaporte" className="font-serif text-xl font-semibold">
            Pasaporte
          </h2>
          <span className="text-sm font-extrabold">
            {stamps.length} de {total}
          </span>
        </div>
        <div
          role="progressbar"
          aria-label="Cafeterías que ya conoces"
          aria-valuemin={0}
          aria-valuemax={total}
          aria-valuenow={stamps.length}
          className="mt-2 h-2.5 overflow-hidden rounded-full bg-cream"
        >
          <span className="block h-full rounded-full bg-forest" style={{ width: `${total ? (stamps.length / total) * 100 : 0}%` }} />
        </div>
      </div>
      <ul className="grid grid-cols-3 justify-items-center gap-x-2 gap-y-4">
        {shown.map((s) => (
          <li key={s.cafeId}>
            <button
              type="button"
              aria-haspopup="dialog"
              aria-label={`${s.cafeName}: ver tus visitas`}
              onClick={() => {
                setOpenId(s.cafeId);
                setIsOpen(true);
              }}
              className="rounded-full transition-transform active:scale-95"
            >
              <Stamp cafeId={s.cafeId} name={s.cafeName} />
            </button>
          </li>
        ))}
        {Array.from({ length: empty }, (_, i) => (
          <li key={`vacio-${i}`} aria-hidden>
            <div className="flex size-21 items-center justify-center rounded-full border-2 border-dashed border-latte text-2xl font-bold text-latte">?</div>
          </li>
        ))}
      </ul>
      {!all && stamps.length > SHOWN ? (
        <Button variant="secondary" onClick={() => setAll(true)}>
          Ver los {stamps.length} sellos
        </Button>
      ) : null}
      {suggestion ? (
        <AppLink href={`/c/${suggestion.slug}`} className="flex min-h-14 items-center gap-3 rounded-2xl bg-leaf px-4 py-3">
          <span className="min-w-0 flex-1">
            <span className="block text-sm">¿Y si tu próximo sello es de...?</span>
            <span className="block font-extrabold">{suggestion.name}</span>
          </span>
          <ChevronIcon size={18} className="shrink-0 text-forest" />
        </AppLink>
      ) : null}
      <Sheet open={isOpen && open !== undefined} title={open?.cafeName ?? ""} onClose={() => setIsOpen(false)}>
        {open ? <CafeJournal cafeId={open.cafeId} visits={visits.filter((v) => v.cafeId === open.cafeId)} /> : null}
      </Sheet>
    </section>
  );
}
