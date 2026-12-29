"use client";

import { useState } from "react";
import { MoreIcon } from "@/shared/ui/icons";
import { PanelLink } from "@/shared/ui/panel-link";
import { Sheet } from "@/shared/ui/sheet";
import { editCafeHref, QUICK_EDITS } from "../domain/edit-links";

/** Botón de tres puntos sobre la portada de la ficha pública: abre directo lo que se quiera editar. Solo para quien puede editarla. */
export function QuickEditMenu({ cafe }: { cafe: { id: string; name: string } }) {
  const [open, setOpen] = useState(false);
  // Al regresar, la ficha se conserva como estaba: la hoja tiene que quedar cerrada.
  const close = () => setOpen(false);
  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        aria-label="Editar cafetería"
        onClick={() => setOpen(true)}
        className="flex size-11 items-center justify-center rounded-full bg-card text-ink shadow-soft"
      >
        <MoreIcon />
      </button>
      <Sheet open={open} title="Editar" eyebrow={<p className="text-sm font-bold text-forest">{cafe.name}</p>} onClose={close}>
        <nav aria-label="Qué editar" className="flex flex-col gap-2.5">
          {QUICK_EDITS.map(({ sheet, label, summary }) => (
            <PanelLink key={sheet} href={editCafeHref(cafe.id, "ficha", sheet)} title={label} summary={summary} onClick={close} />
          ))}
          <PanelLink href={editCafeHref(cafe.id, "ficha")} title="Editar todo" summary="La ficha completa" onClick={close} />
        </nav>
      </Sheet>
    </>
  );
}
