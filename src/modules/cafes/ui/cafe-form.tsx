"use client";

import { startTransition, useActionState, type FormEvent } from "react";
import type { ActionResult } from "@/shared/lib/errors";
import { Field, Select, StatusMessage, TextArea, TextInput } from "@/shared/ui/form";
import { saveCafe } from "../actions/cafe-actions";
import type { CafeDetail } from "../data/cafe-repository";
import { CAFE_STATUS_LABELS, CAFE_STATUSES } from "../domain/schemas";
import { LocationPicker } from "./location-picker";

const PRICE_LEVELS = [
  { value: "1", label: "$ (económico)" },
  { value: "2", label: "$$" },
  { value: "3", label: "$$$" },
  { value: "4", label: "$$$$ (especial)" },
];

/** Datos generales y ubicación. Sirve para alta y edición (DRY). */
export function CafeForm({ cafe }: { cafe?: CafeDetail }) {
  const [state, action, pending] = useActionState<ActionResult<{ id: string }> | null, FormData>(saveCafe, null);
  const errors = state && !state.ok ? state.fieldErrors ?? {} : {};
  const coords = cafe?.lat != null && cafe?.lng != null ? { lat: cafe.lat, lng: cafe.lng } : null;

  // Se envía con onSubmit para que React no reinicie los campos si hay errores.
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    startTransition(() => action(formData));
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      {cafe ? <input type="hidden" name="id" value={cafe.id} /> : null}

      <Field label="Nombre" htmlFor="name" errors={errors.name}>
        <TextInput id="name" name="name" required defaultValue={cafe?.name} />
      </Field>

      <Field label="Ubicación" errors={[...(errors.lat ?? []), ...(errors.lng ?? [])]}>
        <LocationPicker initial={coords} />
      </Field>

      <Field label="Dirección" htmlFor="address" errors={errors.address}>
        <TextInput id="address" name="address" defaultValue={cafe?.address ?? ""} autoComplete="street-address" />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Colonia" htmlFor="neighborhood" errors={errors.neighborhood}>
          <TextInput id="neighborhood" name="neighborhood" defaultValue={cafe?.neighborhood ?? ""} />
        </Field>
        <Field label="Ciudad" htmlFor="city" errors={errors.city}>
          <TextInput id="city" name="city" defaultValue={cafe?.city ?? "Matamoros"} />
        </Field>
      </div>

      <Field label="Descripción" htmlFor="description" errors={errors.description}>
        <TextArea id="description" name="description" defaultValue={cafe?.description ?? ""} />
      </Field>

      <div className="grid grid-cols-2 gap-3">
        <Field label="Precios" htmlFor="priceLevel" errors={errors.priceLevel}>
          <Select id="priceLevel" name="priceLevel" defaultValue={cafe?.priceLevel?.toString() ?? ""}>
            <option value="">Sin definir</option>
            {PRICE_LEVELS.map((p) => (
              <option key={p.value} value={p.value}>
                {p.label}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Estado" htmlFor="status" errors={errors.status}>
          <Select id="status" name="status" defaultValue={cafe?.status ?? "active"}>
            {CAFE_STATUSES.map((s) => (
              <option key={s} value={s}>
                {CAFE_STATUS_LABELS[s]}
              </option>
            ))}
          </Select>
        </Field>
      </div>

      <Field label="Teléfono" htmlFor="phone" errors={errors.phone}>
        <TextInput id="phone" name="phone" type="tel" defaultValue={cafe?.phone ?? ""} />
      </Field>
      <Field label="Instagram" htmlFor="instagram" hint="Solo el usuario, sin @" errors={errors.instagram}>
        <TextInput id="instagram" name="instagram" defaultValue={cafe?.instagram ?? ""} />
      </Field>
      <Field label="Sitio web" htmlFor="website" errors={errors.website}>
        <TextInput id="website" name="website" type="url" defaultValue={cafe?.website ?? ""} />
      </Field>

      <label className="flex min-h-12 items-center gap-3 font-semibold">
        <input type="checkbox" name="isPublished" defaultChecked={cafe?.isPublished ?? false} className="size-5 accent-forest" />
        Mostrar en el directorio público
      </label>

      <button type="submit" disabled={pending} className="min-h-12 rounded-2xl bg-forest font-semibold text-paper disabled:opacity-60">
        {pending ? "Guardando..." : cafe ? "Guardar cambios" : "Crear cafetería"}
      </button>
      {state ? <StatusMessage ok={state.ok}>{state.ok ? state.message : state.error}</StatusMessage> : null}
    </form>
  );
}
