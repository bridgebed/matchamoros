"use client";

import { useState, type FormEvent } from "react";
import { formatDistance, type LatLng } from "@/shared/lib/geo";
import type { SuggestedAddress } from "@/shared/lib/nominatim";
import { AppLink } from "@/shared/ui/app-link";
import { StatusMessage } from "@/shared/ui/form";
import { BeanIcon, PinIcon } from "@/shared/ui/icons";
import { useActionFeedback } from "@/shared/ui/use-action-feedback";
import { createCafe } from "../actions/cafe-actions";
import { findLikelyDuplicate, type NearbyCafe } from "../domain/profile";
import { LocationField } from "./location-field";
import { useAddressSuggestion } from "./use-address-suggestion";

/**
 * Alta rápida: solo el pin y el nombre. La dirección se sugiere desde el pin y todo lo
 * demás se llena después, en la ficha. Avisa si ya tienes una cafetería en ese punto.
 * `suggested` es lo que ya se sabe, si alguien la sugirió.
 */
export function QuickCafeForm({ existing, suggested }: { existing: NearbyCafe[]; suggested?: { name: string; instagram: string } }) {
  const [name, setName] = useState(suggested?.name ?? "");
  const [point, setPoint] = useState<LatLng | null>(null);
  const [pasted, setPasted] = useState<SuggestedAddress | null>(null);
  const [missingPin, setMissingPin] = useState(false);
  const { suggestion: fromPin, loading } = useAddressSuggestion(point);
  const suggestion = pasted ?? fromPin;
  const { pending, result, run } = useActionFeedback<{ id: string }>();
  const errors = result && !result.ok ? (result.fieldErrors ?? {}) : {};
  const duplicate = findLikelyDuplicate(name, point, existing);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!point) {
      setMissingPin(true);
      return;
    }
    const formData = new FormData(event.currentTarget);
    run(() => createCafe(formData));
  }

  const placeLine = suggestion ? [suggestion.address, suggestion.neighborhood].filter(Boolean).join(", ") : null;

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <LocationField
        initial={null}
        onChange={(p, address) => {
          setPoint(p);
          setPasted(address);
          setMissingPin(false);
        }}
      />
      {missingPin ? <p className="-mt-2 text-sm font-bold text-red-700">Falta el pin: ponlo donde está la cafetería.</p> : null}

      {point ? (
        <div className="flex items-start gap-3 rounded-2xl bg-card px-4 py-3">
          <PinIcon size={20} className="mt-0.5 shrink-0 text-forest" />
          <div className="min-w-0">
            <p className="font-extrabold">{placeLine ?? (loading ? "Buscando la dirección..." : "Pin puesto")}</p>
            <p className="text-sm text-forest">
              {placeLine ? `${pasted ? "La dirección que pegaste" : "Dirección sugerida por el pin"} · puedes corregirla después` : "La dirección la puedes escribir después"}
            </p>
          </div>
        </div>
      ) : null}
      <input type="hidden" name="address" value={suggestion?.address ?? ""} />
      <input type="hidden" name="neighborhood" value={suggestion?.neighborhood ?? ""} />
      <input type="hidden" name="city" value={suggestion?.city ?? "Matamoros"} />

      {suggested?.instagram ? <input type="hidden" name="instagram" value={suggested.instagram} /> : null}

      <div className="flex flex-col gap-1.5">
        <label htmlFor="name" className="font-extrabold">
          ¿Cómo se llama?
        </label>
        <input
          id="name"
          name="name"
          required
          autoComplete="off"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="min-h-13 w-full rounded-2xl border-2 border-latte bg-card px-4 text-lg font-semibold text-ink focus:border-forest focus:outline-none focus:ring-4 focus:ring-forest/15"
        />
        {errors.name?.map((e) => (
          <p key={e} className="text-sm text-red-700">
            {e}
          </p>
        ))}
      </div>

      {duplicate ? (
        <div className="flex items-center gap-3 rounded-2xl bg-clay/25 px-4 py-3 text-clay-ink">
          <span aria-hidden className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-leaf">
            <BeanIcon size={14} />
          </span>
          <div className="min-w-0">
            <p className="font-extrabold">
              ¿Es esta? Ya tienes «{duplicate.cafe.name}» a {formatDistance(duplicate.km)}
            </p>
            <AppLink href={`/diario/cafeterias/${duplicate.cafe.id}`} className="font-extrabold underline">
              Abrir su ficha
            </AppLink>
          </div>
        </div>
      ) : null}

      <button
        type="submit"
        disabled={pending}
        className="mt-2 min-h-14 rounded-2xl bg-clay text-lg font-extrabold text-clay-ink shadow-[0_5px_0_#b8694d] active:translate-y-0.5 active:shadow-[0_3px_0_#b8694d] disabled:opacity-60"
      >
        {pending ? "Creando..." : "Crear y seguir llenando"}
      </button>
      {result && !result.ok ? <StatusMessage ok={false}>{result.error}</StatusMessage> : null}
      <AppLink href="/diario/cafeterias/importar" className="flex min-h-11 items-center justify-center font-bold text-forest underline">
        ¿Varias a la vez? Importar desde JSON
      </AppLink>
    </form>
  );
}
