"use client";

import { createContext, useContext, useEffect, useRef, type ReactNode } from "react";
import { CloseIcon } from "./icons";

interface SheetControls {
  /** Cierra la hoja. Con mensaje, avisa que se guardó (lo muestra quien abrió la hoja). */
  done: (message?: string) => void;
  close: () => void;
}

const SheetContext = createContext<SheetControls | null>(null);

/** Para que un editor dentro de una hoja la cierre al guardar. Fuera de una hoja es `null`. */
export const useSheet = () => useContext(SheetContext);

/**
 * Hoja que sube desde abajo en el celular y queda centrada en escritorio.
 * Usa <dialog> modal: atrapa el foco, cierra con Escape y tocando afuera.
 * El contenido solo existe mientras está abierta, así cada vez arranca con datos frescos.
 */
export function Sheet({
  open,
  title,
  eyebrow,
  action,
  onClose,
  onDone,
  children,
}: {
  open: boolean;
  title: string;
  /** Renglón chico arriba del título. */
  eyebrow?: ReactNode;
  /** Botón junto al de cerrar. */
  action?: ReactNode;
  onClose: () => void;
  onDone?: (message?: string) => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
      document.documentElement.style.overflow = "hidden";
    }
    if (!open && dialog.open) dialog.close();
    return () => {
      document.documentElement.style.overflow = "";
    };
  }, [open]);

  const controls: SheetControls = {
    close: onClose,
    done: (message) => {
      onClose();
      onDone?.(message);
    },
  };

  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="m-0 mt-auto max-h-[92dvh] w-full max-w-none overflow-y-auto overscroll-contain rounded-t-[1.75rem] bg-paper p-0 text-ink backdrop:bg-ink/45 lg:m-auto lg:max-w-xl lg:rounded-[1.75rem]"
    >
      {open ? (
        <div className="flex flex-col px-5">
          <div className="sticky top-0 z-10 -mx-5 flex flex-col bg-paper px-5 pb-3 pt-2">
            <span aria-hidden className="mb-2 h-1.5 w-11 self-center rounded-full bg-latte lg:hidden" />
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0 flex-1">
                {eyebrow}
                <h2 className="font-serif text-2xl font-semibold leading-tight">{title}</h2>
              </div>
              {action}
              <button
                type="button"
                onClick={onClose}
                aria-label="Cerrar"
                className="flex size-11 shrink-0 items-center justify-center rounded-full bg-cream text-ink"
              >
                <CloseIcon size={18} />
              </button>
            </div>
          </div>
          <SheetContext value={controls}>
            <div className="flex flex-col gap-4 pb-[max(1.25rem,env(safe-area-inset-bottom))]">{children}</div>
          </SheetContext>
        </div>
      ) : null}
    </dialog>
  );
}

/**
 * Botones de guardar/cancelar al pie de un editor. Dentro de una hoja quedan pegados abajo
 * y "Cancelar" la cierra (o hace lo que diga `onCancel`, p. ej. volver a una lista);
 * fuera de una hoja y sin `onCancel`, Cancelar no aparece.
 */
export function SheetFooter({ children, onCancel }: { children: ReactNode; onCancel?: () => void }) {
  const sheet = useSheet();
  const cancel = onCancel ?? sheet?.close;
  return (
    <div
      className={`flex gap-2 ${sheet ? "sticky bottom-0 -mx-5 mt-2 border-t border-cream bg-paper px-5 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))]" : ""}`}
    >
      {cancel ? (
        <button
          type="button"
          onClick={cancel}
          className="min-h-12 flex-1 rounded-2xl border border-forest px-4 font-bold text-forest"
        >
          Cancelar
        </button>
      ) : null}
      <div className="flex flex-[2] flex-col">{children}</div>
    </div>
  );
}
