"use client";

import { useState } from "react";
import { groupBy } from "@/shared/lib/collections";
import { Button, Field, Select, StatusMessage, TextInput } from "@/shared/ui/form";
import { useActionFeedback } from "@/shared/ui/use-action-feedback";
import { saveCafeAttributes } from "../actions/cafe-actions";
import type { AttributeDefinition } from "../data/cafe-repository";
import type { AttributesInput } from "../domain/schemas";

const GROUP_LABELS: Record<string, string> = {
  amenidades: "Amenidades",
  ambiente: "Ambiente",
  pago: "Pago",
  servicio: "Servicio",
};

/**
 * Pinta cualquier atributo según su tipo. Un atributo nuevo en la base de
 * datos aparece aquí sin cambiar código (principio abierto/cerrado).
 */
export function AttributePicker({
  cafeId,
  definitions,
  initial,
}: {
  cafeId: string;
  definitions: AttributeDefinition[];
  initial: AttributesInput;
}) {
  const [values, setValues] = useState<AttributesInput>(initial);
  const { pending, result, run } = useActionFeedback();
  const set = (key: string, value: AttributesInput[string]) => setValues((v) => ({ ...v, [key]: value }));

  const groups = groupBy(definitions, (d) => d.group);

  return (
    <div className="flex flex-col gap-4">
      {groups.map(([group, defs]) => (
        <fieldset key={group} className="flex flex-col gap-2">
          <legend className="mb-1 font-serif text-lg">{GROUP_LABELS[group] ?? group}</legend>
          {defs.map((def) => (
            <AttributeInput key={def.key} def={def} value={values[def.key] ?? null} onChange={(v) => set(def.key, v)} />
          ))}
        </fieldset>
      ))}
      <Button disabled={pending} onClick={() => run(() => saveCafeAttributes(cafeId, values))}>
        {pending ? "Guardando..." : "Guardar atributos"}
      </Button>
      {result ? <StatusMessage ok={result.ok}>{result.ok ? result.message : result.error}</StatusMessage> : null}
    </div>
  );
}

function AttributeInput({
  def,
  value,
  onChange,
}: {
  def: AttributeDefinition;
  value: AttributesInput[string];
  onChange: (value: AttributesInput[string]) => void;
}) {
  const id = `attr-${def.key}`;
  switch (def.type) {
    case "boolean":
      return (
        <label className="flex min-h-11 items-center gap-3">
          <input
            id={id}
            type="checkbox"
            className="size-5 accent-forest"
            checked={value === true}
            onChange={(e) => onChange(e.target.checked)}
          />
          {def.label}
        </label>
      );
    case "enum":
      return (
        <Field label={def.label} htmlFor={id}>
          <Select id={id} value={typeof value === "string" ? value : ""} onChange={(e) => onChange(e.target.value || null)}>
            <option value="">Sin definir</option>
            {def.options?.map((o) => (
              <option key={o} value={o}>
                {o}
              </option>
            ))}
          </Select>
        </Field>
      );
    case "number":
      return (
        <Field label={def.label} htmlFor={id}>
          <TextInput
            id={id}
            type="number"
            inputMode="decimal"
            value={typeof value === "number" ? value : ""}
            onChange={(e) => onChange(e.target.value === "" ? null : Number(e.target.value))}
          />
        </Field>
      );
    default:
      return (
        <Field label={def.label} htmlFor={id}>
          <TextInput id={id} value={typeof value === "string" ? value : ""} onChange={(e) => onChange(e.target.value || null)} />
        </Field>
      );
  }
}
