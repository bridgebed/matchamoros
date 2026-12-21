"use client";

import { useState, type ReactNode } from "react";
import { CheckIcon, ChevronIcon } from "./icons";
import { Sheet } from "./sheet";
import { useNotify } from "./toast";

/**
 * Renglón de una ficha: título y resumen de lo capturado. Al tocarlo abre una hoja
 * con el editor; al guardar, la hoja se cierra y sale un aviso.
 * `state`: "done" muestra una palomita, "missing" lo resalta con su botón de agregar.
 */
export function SheetRow({
  title,
  summary,
  state = "neutral",
  actionLabel,
  sheetTitle,
  children,
}: {
  title: string;
  summary: ReactNode;
  state?: "done" | "missing" | "neutral";
  /** Texto del botón a la derecha (p. ej. "Agregar"). Sin él, sale una palomita o una flecha. */
  actionLabel?: string;
  sheetTitle?: string;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const notify = useNotify();
  const missing = state === "missing";

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        className={`flex min-h-16 w-full items-center gap-3 rounded-3xl p-4 text-left shadow-soft transition-transform active:scale-[0.99] ${
          missing ? "bg-clay/25 text-clay-ink" : "bg-card text-ink"
        }`}
      >
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="text-base font-extrabold">{title}</span>
          <span className={`text-sm ${missing ? "" : "text-forest"}`}>{summary}</span>
        </span>
        {actionLabel ? (
          <span
            className={`shrink-0 rounded-full px-3.5 py-2 text-sm font-extrabold ${
              missing ? "bg-clay text-clay-ink" : "bg-forest text-paper"
            }`}
          >
            {actionLabel}
          </span>
        ) : state === "done" ? (
          <CheckIcon size={22} className="shrink-0 text-forest" aria-label="Listo" />
        ) : (
          <ChevronIcon size={20} className="shrink-0 text-forest" />
        )}
      </button>
      <Sheet open={open} title={sheetTitle ?? title} onClose={() => setOpen(false)} onDone={(m) => m && notify(m)}>
        {children}
      </Sheet>
    </>
  );
}
