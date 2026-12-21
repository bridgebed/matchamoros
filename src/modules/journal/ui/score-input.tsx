"use client";

import { BeanIcon } from "@/shared/ui/icons";

/** Calificación de 1 a 5 con granos grandes para el dedo. Tocar el mismo la borra. */
export function ScoreInput({
  label,
  value,
  onChange,
  name,
}: {
  label: string;
  value: number | null;
  onChange: (value: number | null) => void;
  name: string;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="flex items-center justify-between gap-2">
      <span className="text-ink">{label}</span>
      <span className="flex">
        {[1, 2, 3, 4, 5].map((n) => {
          const active = value !== null && n <= value;
          return (
            <button
              key={n}
              type="button"
              role="radio"
              aria-checked={value === n}
              aria-label={`${n} de 5`}
              data-name={name}
              onClick={() => onChange(value === n ? null : n)}
              className="flex h-11 w-9 items-center justify-center transition active:scale-90"
            >
              <BeanIcon size={20} filled={active} />
            </button>
          );
        })}
      </span>
    </div>
  );
}
