"use client";

import { useState, type FormEvent } from "react";
import type { LatLng } from "@/shared/lib/geo";
import { Button, Field, StatusMessage, TextArea, TextInput } from "@/shared/ui/form";
import { PinIcon } from "@/shared/ui/icons";
import { Segmented } from "@/shared/ui/segmented";
import { SheetFooter, useSheet } from "@/shared/ui/sheet";
import { useActionFeedback } from "@/shared/ui/use-action-feedback";
import { saveCafe } from "../actions/cafe-actions";
import type { CafeDetail } from "../data/cafe-repository";
import { CAFE_STATUSES } from "../domain/schemas";
import { LocationPicker } from "./location-picker";
import { useAddressSuggestion } from "./use-address-suggestion";

const PRICE_LEVELS = [
  { value: "1", label: "$" },
  { value: "2", label: "$$" },
  { value: "3", label: "$$$" },
  { value: "4", label: "$$$$" },
] as const;

/** Textos cortos para que quepan en botones pegados. */
const STATUS_OPTIONS: { value: (typeof CAFE_STATUSES)[number]; label: string }[] = [
  { value: "active", label: "Sí" },
  { value: "temporarily_closed", label: "Cerrada un tiempo" },
  { value: "closed", label: "Cerró" },
];

const DESCRIPTION_MAX = 1000;

/** Datos generales y contacto de una cafetería ya creada (la hoja "Datos y contacto"). */
export function CafeForm({ cafe }: { cafe: CafeDetail }) {
  const { pending, result, run } = useActionFeedback<{ id: string }>();
  const sheet = useSheet();
  const errors = result && !result.ok ? (result.fieldErrors ?? {}) : {};

  const [priceLevel, setPriceLevel] = useState(cafe.priceLevel?.toString() ?? "");
  const [status, setStatus] = useState<string>(cafe.status);
  const [description, setDescription] = useState(cafe.description ?? "");
  const [place, setPlace] = useState({
    address: cafe.address ?? "",
    neighborhood: cafe.neighborhood ?? "",
    city: cafe.city ?? "Matamoros",
  });
  const [movingPin, setMovingPin] = useState(false);
  const [movedTo, setMovedTo] = useState<LatLng | null>(null);
  const { suggestion } = useAddressSuggestion(movedTo);
  // (0, 0) es una cafetería que se guardó sin pin: el mapa abre en Matamoros, no en el mar.
  const coords = cafe.lat != null && cafe.lng != null && (cafe.lat !== 0 || cafe.lng !== 0) ? { lat: cafe.lat, lng: cafe.lng } : null;

  // Si moviste el pin, ofrece la dirección del nuevo punto (sin pisar lo que escribiste).
  const offer =
    suggestion && (suggestion.address ?? "") !== place.address
      ? [suggestion.address, suggestion.neighborhood].filter(Boolean).join(", ")
      : null;

  // Se envía con onSubmit para que React no reinicie los campos si hay errores.
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    run(() => saveCafe(null, formData), () => sheet?.done("Datos guardados"));
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <input type="hidden" name="id" value={cafe.id} />

      <Field label="Nombre" htmlFor="name" errors={errors.name}>
        <TextInput id="name" name="name" required defaultValue={cafe.name} />
      </Field>

      <Field label="Ubicación" errors={errors.lat ?? errors.lng}>
        {movingPin ? (
          <LocationPicker initial={coords} onChange={setMovedTo} className="h-64" />
        ) : (
          <div className="flex items-center gap-3 rounded-2xl bg-card px-4 py-3">
            <PinIcon size={20} className="shrink-0 text-forest" />
            <span className="flex-1 text-sm">{coords ? "Pin puesto en el mapa" : "Falta el pin"}</span>
            <Button variant="ghost" className="min-h-10 px-0" onClick={() => setMovingPin(true)}>
              {coords ? "Mover el pin" : "Poner el pin"}
            </Button>
            <input type="hidden" name="lat" value={coords?.lat ?? ""} />
            <input type="hidden" name="lng" value={coords?.lng ?? ""} />
          </div>
        )}
      </Field>
      {offer ? (
        <button
          type="button"
          onClick={() =>
            setPlace((p) => ({
              address: suggestion?.address ?? p.address,
              neighborhood: suggestion?.neighborhood ?? p.neighborhood,
              city: suggestion?.city ?? p.city,
            }))
          }
          className="-mt-2 rounded-2xl bg-leaf px-4 py-3 text-left text-sm"
        >
          <span className="font-extrabold">Usar la dirección del pin:</span> {offer}
        </button>
      ) : null}

      <Field label="Dirección" htmlFor="address" errors={errors.address}>
        <TextInput
          id="address"
          name="address"
          autoComplete="street-address"
          value={place.address}
          onChange={(e) => setPlace((p) => ({ ...p, address: e.target.value }))}
        />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Colonia" htmlFor="neighborhood" errors={errors.neighborhood}>
          <TextInput
            id="neighborhood"
            name="neighborhood"
            value={place.neighborhood}
            onChange={(e) => setPlace((p) => ({ ...p, neighborhood: e.target.value }))}
          />
        </Field>
        <Field label="Ciudad" htmlFor="city" errors={errors.city}>
          <TextInput id="city" name="city" value={place.city} onChange={(e) => setPlace((p) => ({ ...p, city: e.target.value }))} />
        </Field>
      </div>

      <div className="flex flex-col gap-1">
        <Segmented
          label="¿Qué tan caro?"
          name="priceLevel"
          allowEmpty
          options={PRICE_LEVELS}
          value={priceLevel}
          onChange={setPriceLevel}
        />
        <p className="text-sm text-forest">Piensa en lo que cuesta un latte comparado con otras de la ciudad.</p>
      </div>

      <Field label="Descripción" htmlFor="description" errors={errors.description}>
        <TextArea
          id="description"
          name="description"
          maxLength={DESCRIPTION_MAX}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Lo que le dirías a un amigo para que vaya"
        />
        <span className="self-end text-xs font-bold text-forest">
          {description.length}/{DESCRIPTION_MAX}
        </span>
      </Field>

      <h3 className="-mb-1 mt-1 font-serif text-xl font-semibold">Contacto</h3>
      <Field label="Instagram" htmlFor="instagram" errors={errors.instagram}>
        <div className="flex min-h-12 items-center rounded-2xl border border-latte bg-card pl-4 focus-within:border-forest focus-within:ring-2 focus-within:ring-forest/20">
          <span aria-hidden className="font-extrabold text-forest">
            @
          </span>
          <input
            id="instagram"
            name="instagram"
            defaultValue={cafe.instagram ?? ""}
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            placeholder="usuario o enlace del perfil"
            className="min-h-11 min-w-0 flex-1 bg-transparent pl-0.5 pr-4 text-base text-ink focus:outline-none"
          />
        </div>
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Teléfono" htmlFor="phone" errors={errors.phone}>
          <TextInput id="phone" name="phone" type="tel" inputMode="tel" autoComplete="tel" defaultValue={cafe.phone ?? ""} />
        </Field>
        <Field label="Sitio web" htmlFor="website" errors={errors.website}>
          <TextInput
            id="website"
            name="website"
            inputMode="url"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            placeholder="cafe.mx"
            defaultValue={cafe.website ?? ""}
          />
        </Field>
      </div>

      <Segmented
        label="¿Sigue abierta?"
        name="status"
        size="sm"
        options={STATUS_OPTIONS}
        value={status}
        onChange={(v) => setStatus(v || "active")}
      />

      <SheetFooter>
        <Button type="submit" disabled={pending}>
          {pending ? "Guardando..." : "Guardar"}
        </Button>
        {result && !result.ok ? <StatusMessage ok={false}>{result.error}</StatusMessage> : null}
      </SheetFooter>
    </form>
  );
}
