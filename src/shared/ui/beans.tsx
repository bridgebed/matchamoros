import { BeanIcon } from "./icons";

/** Calificación de 1 a 5 con granos de café, para leer (no editable). */
export function Beans({ score, max = 5, size = 14, label }: { score: number; max?: number; size?: number; label?: string }) {
  const full = Math.round(score);
  return (
    <span role="img" aria-label={label ?? `${score} de ${max}`} className="inline-flex shrink-0 gap-0.5">
      {Array.from({ length: max }, (_, i) => i + 1).map((n) => (
        <BeanIcon key={n} size={size} filled={n <= full} />
      ))}
    </span>
  );
}
