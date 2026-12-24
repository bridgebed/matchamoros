"use client";

import { useState, type FormEvent } from "react";
import { Button, Field, StatusMessage, TextInput } from "@/shared/ui/form";
import { useNotify } from "@/shared/ui/toast";
import { useActionFeedback } from "@/shared/ui/use-action-feedback";
import { addCafeMember, removeCafeMember } from "../actions/user-actions";
import type { TeamMember } from "../domain/user";

/** El encargado agrega o quita a quienes le ayudan con la ficha. */
export function CafeTeamEditor({ cafeId, team }: { cafeId: string; team: TeamMember[] }) {
  const [email, setEmail] = useState("");
  const { pending, result, run } = useActionFeedback();
  const notify = useNotify();

  function add(event: FormEvent) {
    event.preventDefault();
    run(() => addCafeMember(cafeId, email), () => {
      setEmail("");
      notify("Ya es parte de tu equipo");
    });
  }

  return (
    <>
      <p className="text-sm text-forest">Pueden editar la ficha igual que tú, pero no agregar ni quitar a otras personas.</p>
      <ul className="divide-y divide-cream rounded-3xl bg-card px-4 shadow-soft">
        {team.map((m) => (
          <li key={m.userId} className="flex min-h-14 items-center justify-between gap-3 py-2">
            <span className="min-w-0">
              <span className="block font-bold">{m.name}</span>
              <span className="block text-sm text-forest wrap-anywhere">{m.email}</span>
            </span>
            {m.isLead ? (
              <span className="text-sm font-bold text-forest">Titular</span>
            ) : (
              <Button
                variant="ghost"
                disabled={pending}
                aria-label={`Quitar a ${m.name}`}
                onClick={() => run(() => removeCafeMember(cafeId, m.userId), () => notify(`${m.name} ya no puede editar la ficha`))}
              >
                Quitar
              </Button>
            )}
          </li>
        ))}
      </ul>
      <form onSubmit={add} className="flex flex-col gap-3">
        <Field label="Correo de su cuenta" htmlFor="member-email" hint="Primero debe pedir acceso en Matchamoros y que se lo aprueben.">
          <TextInput id="member-email" type="email" required autoCapitalize="none" value={email} onChange={(e) => setEmail(e.target.value)} />
        </Field>
        <Button type="submit" disabled={pending}>
          Agregar a mi equipo
        </Button>
        {result && !result.ok ? <StatusMessage ok={false}>{result.error}</StatusMessage> : null}
      </form>
    </>
  );
}
