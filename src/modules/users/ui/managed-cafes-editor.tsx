"use client";

import { useState } from "react";
import { Button, Field, Select, StatusMessage } from "@/shared/ui/form";
import { useNotify } from "@/shared/ui/toast";
import { useActionFeedback } from "@/shared/ui/use-action-feedback";
import { setCafeManager } from "../actions/user-actions";
import type { AppUser, CafeAssignment } from "../domain/user";

export interface CafeOption {
  id: string;
  name: string;
  neighborhood: string | null;
}

/** Asigna cafeterías a una cuenta para que edite sus fichas, o se las quita. */
export function ManagedCafesEditor({ user, managed, cafes }: { user: AppUser; managed: CafeAssignment[]; cafes: CafeOption[] }) {
  const [cafeId, setCafeId] = useState("");
  const { pending, result, run } = useActionFeedback();
  const notify = useNotify();
  const available = cafes.filter((c) => !managed.some((m) => m.cafeId === c.id));
  const chosen = available.find((c) => c.id === cafeId);

  return (
    <section aria-label="Cafeterías que administra" className="flex flex-col gap-3 rounded-3xl bg-card p-4 shadow-soft">
      <div>
        <h3 className="text-base font-extrabold">Cafeterías que administra</h3>
        <p className="text-sm text-forest">
          Edita datos, horario, menú, promos y fotos, y sus cambios se ven de inmediato. Publicarla u ocultarla lo decides tú.
        </p>
      </div>
      {managed.length > 0 ? (
        <ul className="divide-y divide-cream">
          {managed.map((m) => (
            <li key={m.cafeId} className="flex min-h-12 items-center justify-between gap-3">
              <span className="font-bold">{m.cafeName}</span>
              <Button
                variant="ghost"
                disabled={pending}
                aria-label={`Quitarle ${m.cafeName}`}
                onClick={() => run(() => setCafeManager(m.cafeId, user.id, false), () => notify(`${user.name} ya no administra ${m.cafeName}`))}
              >
                Quitar
              </Button>
            </li>
          ))}
        </ul>
      ) : null}
      <Field label={managed.length ? "Asignarle otra" : "Asignarle una cafetería"} htmlFor="managed-cafe">
        <Select id="managed-cafe" value={chosen ? cafeId : ""} onChange={(e) => setCafeId(e.target.value)}>
          <option value="">Elige una</option>
          {available.map((c) => (
            <option key={c.id} value={c.id}>
              {c.neighborhood ? `${c.name} (${c.neighborhood})` : c.name}
            </option>
          ))}
        </Select>
      </Field>
      <Button
        disabled={pending || !chosen}
        onClick={() => chosen && run(() => setCafeManager(chosen.id, user.id, true), () => notify(`${user.name} ya administra ${chosen.name}`))}
      >
        Asignar
      </Button>
      {result && !result.ok ? <StatusMessage ok={false}>{result.error}</StatusMessage> : null}
    </section>
  );
}
