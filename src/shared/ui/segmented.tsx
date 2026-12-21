"use client";

import { useId } from "react";

/**
 * Opciones excluyentes como botones pegados (en vez de un <select>).
 * Es un grupo de radios: se navega con flechas y lo leen bien los lectores de pantalla.
 * `name` hace que el valor viaje en un <form> normal.
 */
export function Segmented<T extends string>({
  label,
  options,
  value,
  onChange,
  name,
  allowEmpty = false,
  size = "md",
}: {
  label: string;
  options: readonly { value: T; label: string }[];
  value: T | "";
  onChange: (value: T | "") => void;
  name?: string;
  /** Tocar la opción elegida la quita (para valores opcionales). */
  allowEmpty?: boolean;
  size?: "md" | "sm";
}) {
  const id = useId();
  return (
    <fieldset className="flex flex-col gap-1.5">
      <legend className="mb-1.5 font-semibold text-ink">{label}</legend>
      <div className="flex gap-1 rounded-2xl bg-cream p-1">
        {options.map((o) => {
          const checked = value === o.value;
          return (
            <label
              key={o.value}
              className={`flex min-h-11 flex-1 cursor-pointer items-center justify-center rounded-xl px-2 text-center font-extrabold leading-tight transition-colors has-focus-visible:outline-2 has-focus-visible:outline-forest ${
                size === "sm" ? "text-sm" : "text-base"
              } ${checked ? "bg-forest text-paper shadow-soft" : "text-ink"}`}
            >
              <input
                type="radio"
                className="sr-only"
                name={name ?? id}
                value={o.value}
                checked={checked}
                onChange={() => onChange(o.value)}
                onClick={() => {
                  if (allowEmpty && checked) onChange("");
                }}
              />
              {o.label}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
