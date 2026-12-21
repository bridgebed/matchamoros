import { BeanIcon } from "./icons";

/** Calificación de 1 a 5 con granos de café, para leer (no editable). */
export function Beans({ score, size = 14 }: { score: number; size?: number }) {
  const full = Math.round(score);
  return (
    <span role="img" aria-label={`${score} de 5`} className="inline-flex shrink-0 gap-0.5">
      {[1, 2, 3, 4, 5].map((n) => (
        <BeanIcon key={n} size={size} filled={n <= full} />
      ))}
    </span>
  );
}
