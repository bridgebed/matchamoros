"use client";

import { useState, type ReactNode } from "react";
import { CheckIcon, ChevronIcon } from "./icons";
import { Sheet } from "./sheet";
import { useSheetFlow } from "./sheet-flow";
import { useNotify } from "./toast";

/**
 * Renglón de una ficha: título y resumen de lo capturado. Al tocarlo abre una hoja
 * con el editor; al guardar, la hoja se cierra y sale un aviso.
 * `state`: "done" muestra una palomita, "missing" resalta todo el renglón (úsalo en uno solo por pantalla).
 * `gap` dice qué le falta, con un botón para llenarlo. Con `id`, dentro de un `SheetFlow`, se abre desde otra parte.
 */
export function SheetRow({
  id,
  title,
  icon,
  summary,
  state = "neutral",
  gap,
  actionLabel,
  sheetTitle,
  children,
}: {
  id?: string;
  title: string;
  /** Dibujo a la izquierda. */
  icon?: ReactNode;
  summary?: ReactNode;
  state?: "done" | "missing" | "neutral";
  /** Lo que falta por llenar, p. ej. "Falta: precio". */
  gap?: string | null;
  /** Texto del botón a la derecha (p. ej. "Agregar"). Sin él, sale una palomita o una flecha. */
  actionLabel?: string;
  sheetTitle?: string;
  children: ReactNode;
}) {
  const [ownOpen, setOwnOpen] = useState(false);
  const context = useSheetFlow();
  const flow = id ? context : null;
  const open = flow ? flow.openId === id : ownOpen;
  const step = open ? flow?.step : null;
  const close = () => (flow && id ? flow.close(id) : setOwnOpen(false));
  const notify = useNotify();
  const missing = state === "missing";
  const label = actionLabel ?? (gap ? (summary ? "Completar" : "Agregar") : null);

  return (
    <>
      <button
        type="button"
        onClick={() => (flow && id ? flow.open(id) : setOwnOpen(true))}
        aria-haspopup="dialog"
        className={`flex min-h-16 w-full items-center gap-3 rounded-3xl p-4 text-left shadow-soft transition-transform active:scale-[0.99] ${
          missing ? "bg-clay/25 text-clay-ink" : "bg-card text-ink"
        }`}
      >
        {icon}
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="text-base font-extrabold">{title}</span>
          {summary ? <span className={`text-sm wrap-anywhere ${missing ? "" : "text-forest"}`}>{summary}</span> : null}
          {gap ? <span className="text-sm font-bold text-clay-deep">{gap}</span> : null}
        </span>
        {label ? (
          <span
            className={`shrink-0 rounded-full px-3.5 py-2 text-sm font-extrabold ${
              missing ? "bg-clay text-clay-ink" : "bg-forest text-paper"
            }`}
          >
            {label}
          </span>
        ) : state === "done" ? (
          <CheckIcon size={22} className="shrink-0 text-forest" aria-label="Listo" />
        ) : (
          <ChevronIcon size={20} className="shrink-0 text-forest" />
        )}
      </button>
      <Sheet
        open={open}
        title={sheetTitle ?? title}
        eyebrow={
          step ? (
            <p role="status" className="text-sm font-bold text-forest">
              {step.saved ? `${step.saved}. ` : ""}Paso {step.index + 1} de {step.total}
            </p>
          ) : null
        }
        action={
          step && id ? (
            <button type="button" onClick={() => flow?.next(id)} className="min-h-11 shrink-0 rounded-full px-3 font-extrabold text-forest underline">
              {/* "Saltar" avisa que lo escrito sin guardar no se conserva. */}
              {gap ? "Saltar" : step.index + 1 < step.total ? "Siguiente" : "Terminar"}
            </button>
          ) : null
        }
        onClose={close}
        onDone={(message) => {
          if (message) notify(message);
          if (id) flow?.next(id, message);
        }}
      >
        {children}
      </Sheet>
    </>
  );
}
