"use client";

import { BeanIcon } from "@/shared/ui/icons";

const SCORE_WORDS = ["No me gustó", "Regular", "Bien", "Muy bien", "¡Me encantó!"];

/** Calificación de 1 a 5 con granos grandes para el dedo. Tocar el mismo la borra. */
export function ScoreInput({
  label,
  value,
  onChange,
  name,
  words = false,
}: {
  label: string;
  value: number | null;
  onChange: (value: number | null) => void;
  name: string;
  /** Dice con palabras qué significa lo que elegiste. */
  words?: boolean;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="flex items-center justify-between gap-2">
      <span className="text-ink">
        {label}
        {words && value !== null ? <span className="block text-sm font-bold text-clay-deep">{SCORE_WORDS[value - 1]}</span> : null}
      </span>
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
              className="flex size-11 items-center justify-center transition active:scale-90"
            >
              <BeanIcon size={22} filled={active} className={active ? "motion-safe:animate-pop" : undefined} style={{ animationDelay: `${n * 25}ms` }} />
            </button>
          );
        })}
      </span>
    </div>
  );
}
