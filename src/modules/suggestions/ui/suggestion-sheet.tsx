"use client";

import { useState, type ReactNode } from "react";
import { CONTACT_INSTAGRAM } from "@/shared/lib/config";
import { Button } from "@/shared/ui/form";
import { CheckIcon, ChevronIcon, InstagramIcon, PencilIcon } from "@/shared/ui/icons";
import { Sheet } from "@/shared/ui/sheet";
import type { SuggestionReceipt } from "../domain/suggestion";

/** Botón que abre la hoja de una sugerencia; al enviarla da las gracias o, si ya no caben, manda a Instagram. */
export function SuggestionSheet({
  label,
  hint,
  title,
  eyebrow,
  thanks,
  children,
}: {
  label: string;
  hint: string;
  title: string;
  eyebrow?: string;
  /** Qué sigue después de recibirla. */
  thanks: string;
  /** El formulario, que avisa cuando se envió. */
  children: (onSent: (receipt: SuggestionReceipt) => void) => ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [receipt, setReceipt] = useState<SuggestionReceipt | null>(null);
  const close = () => setOpen(false);
  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        onClick={() => {
          setReceipt(null);
          setOpen(true);
        }}
        className="flex min-h-16 items-center gap-3 rounded-3xl bg-leaf p-4 text-left"
      >
        <PencilIcon size={24} className="shrink-0 text-forest" />
        <span className="flex-1">
          <span className="block font-extrabold">{label}</span>
          <span className="text-sm text-forest">{hint}</span>
        </span>
        <ChevronIcon size={18} className="shrink-0 text-forest" />
      </button>
      <Sheet
        open={open}
        title={receipt === "received" ? "¡Gracias!" : title}
        eyebrow={eyebrow ? <p className="text-sm font-bold text-forest">{eyebrow}</p> : null}
        onClose={close}
      >
        {receipt === "received" ? <Received thanks={thanks} onClose={close} /> : receipt === "full" ? <Full /> : children(setReceipt)}
      </Sheet>
    </>
  );
}

function Received({ thanks, onClose }: { thanks: string; onClose: () => void }) {
  return (
    <>
      <p role="status" className="flex items-start gap-3 rounded-3xl bg-leaf p-4">
        <CheckIcon className="shrink-0 text-forest" />
        Recibimos tu sugerencia. {thanks}
      </p>
      <Button onClick={onClose}>Listo</Button>
    </>
  );
}

function Full() {
  return (
    <>
      <p role="status" className="rounded-3xl bg-cream p-4">
        Por ahora no podemos recibir más sugerencias aquí. Mándanos la tuya por Instagram.
      </p>
      <a
        href={`https://instagram.com/${CONTACT_INSTAGRAM}`}
        target="_blank"
        rel="noreferrer"
        className="flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-forest px-4 font-semibold text-paper"
      >
        <InstagramIcon size={20} />
        Escribir por Instagram
      </a>
    </>
  );
}
