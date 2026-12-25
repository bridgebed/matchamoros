"use client";

import { Button } from "@/shared/ui/form";
import { useSheetFlow } from "@/shared/ui/sheet-flow";
import type { ProfileProgress } from "../domain/profile";

/** Avance de la ficha, qué le falta y un botón para llenarlo todo de corrido. */
export function ProfileProgressCard({ progress }: { progress: ProfileProgress }) {
  const flow = useSheetFlow();
  const { done, total, missing, title, hint } = progress;
  return (
    <section className="flex flex-col gap-2.5 rounded-3xl bg-card p-4 shadow-soft">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="font-serif text-xl font-semibold">{title}</h2>
        <p className="shrink-0 text-sm font-extrabold">
          {done} de {total}
        </p>
      </div>
      <div role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={done} aria-label="Avance de la ficha" className="flex gap-1.5">
        {Array.from({ length: total }, (_, i) => (
          <span key={i} className={`h-2.5 flex-1 rounded-full ${i < done ? "bg-forest" : "bg-cream"}`} />
        ))}
      </div>
      <p className="text-sm">{hint}</p>
      {flow && missing.length > 0 ? <Button onClick={() => flow.start(missing)}>Completar lo que falta</Button> : null}
    </section>
  );
}
