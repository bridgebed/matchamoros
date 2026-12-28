"use client";

import { useState } from "react";
import { Button, Field, Select, StatusMessage } from "@/shared/ui/form";
import { useSheet } from "@/shared/ui/sheet";
import { useActionFeedback } from "@/shared/ui/use-action-feedback";
import { copyFromBranch } from "../actions/copy-actions";
import type { BranchCafe } from "../domain/brand";
import { COPY_PARTS, type CopyPart } from "../domain/copy";

/** Trae a esta ficha lo que ya se capturó en otra sucursal. Nada viene elegido: lo copiado reemplaza a lo que hay. */
export function BranchCopier({ cafeId, branches }: { cafeId: string; branches: BranchCafe[] }) {
  const [fromId, setFromId] = useState(branches[0].id);
  const [parts, setParts] = useState<CopyPart[]>([]);
  const { pending, result, run } = useActionFeedback();
  const sheet = useSheet();
  // La elegida pudo separarse mientras la hoja sigue abierta.
  const from = branches.find((b) => b.id === fromId) ?? branches[0];

  const copy = () =>
    run(async () => {
      const copied = await copyFromBranch(cafeId, from.id, parts);
      if (copied.ok) sheet?.done(copied.message);
      return copied;
    });

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-forest">
        Reemplaza lo que ya tenga esta ficha. En el menú agrega productos y actualiza los que se llaman igual, sin borrar ninguno.
      </p>
      {branches.length > 1 ? (
        <Field label="Copiar de" htmlFor="copy-from">
          <Select id="copy-from" value={from.id} onChange={(e) => setFromId(e.target.value)}>
            {branches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </Select>
        </Field>
      ) : null}
      <fieldset disabled={pending} className="divide-y divide-cream rounded-3xl bg-card px-4 shadow-soft">
        <legend className="sr-only">Qué copiar de {from.name}</legend>
        {COPY_PARTS.map((p) => (
          <label key={p.key} className="flex min-h-12 cursor-pointer items-center justify-between gap-3 font-bold">
            {p.label}
            <input
              type="checkbox"
              className="size-6 accent-forest"
              checked={parts.includes(p.key)}
              onChange={(e) => setParts(e.target.checked ? [...parts, p.key] : parts.filter((k) => k !== p.key))}
            />
          </label>
        ))}
      </fieldset>
      <Button disabled={pending || parts.length === 0} onClick={copy}>
        {pending ? "Copiando…" : `Copiar de ${from.name}`}
      </Button>
      {result && !result.ok ? <StatusMessage ok={false}>{result.error}</StatusMessage> : null}
    </div>
  );
}
