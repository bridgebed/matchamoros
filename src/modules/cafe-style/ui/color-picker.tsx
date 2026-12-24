"use client";

import { useId } from "react";
import { CheckIcon } from "@/shared/ui/icons";
import { CAFE_COLORS, type CafeColor } from "../domain/style";

/** Los colores de la app como círculos. Va dentro de un <fieldset> con su título. */
export function ColorPicker({ value, onChange }: { value: CafeColor; onChange: (color: CafeColor) => void }) {
  const name = useId();
  return (
    <div className="grid grid-cols-4 gap-y-3">
      {CAFE_COLORS.map(({ key, label }) => {
        const checked = value === key;
        return (
          <label
            key={key}
            data-cafe-color={key}
            className="flex cursor-pointer flex-col items-center gap-1.5 rounded-2xl py-1 text-sm font-bold has-focus-visible:outline-2 has-focus-visible:outline-forest"
          >
            <input type="radio" name={name} className="sr-only" checked={checked} onChange={() => onChange(key)} />
            <span
              aria-hidden
              className={`flex size-12 items-center justify-center rounded-full bg-forest text-paper ring-offset-paper ${
                checked ? "ring-2 ring-forest ring-offset-3" : "ring-4 ring-inset ring-leaf"
              }`}
            >
              {checked ? <CheckIcon size={20} /> : null}
            </span>
            {label}
          </label>
        );
      })}
    </div>
  );
}
