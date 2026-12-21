"use client";

import { useState } from "react";
import { groupBy } from "@/shared/lib/collections";
import { Button, Field, StatusMessage, TextInput } from "@/shared/ui/form";
import { Segmented } from "@/shared/ui/segmented";
import { SheetFooter, useSheet } from "@/shared/ui/sheet";
import { useActionFeedback } from "@/shared/ui/use-action-feedback";
import { saveCafeAttributes } from "../actions/cafe-actions";
import type { AttributeDefinition } from "../data/cafe-repository";
import type { AttributesInput } from "../domain/schemas";
import { AttributeIcon } from "./attribute-icons";

const GROUP_LABELS: Record<string, string> = {
  amenidades: "Para quedarse",
  ambiente: "Ambiente",
  pago: "Pagar",
  servicio: "Servicio",
};

const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/**
 * Atributos como fichas que se prenden al tocarlas. Lo que no se marca queda "sin dato", no "no".
 * Pinta cualquier atributo según su tipo: uno nuevo en la base de datos aparece sin cambiar código.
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
  const sheet = useSheet();
  const set = (key: string, value: AttributesInput[string]) => setValues((v) => ({ ...v, [key]: value }));

  const marked = definitions.filter((d) => {
    const v = values[d.key];
    return v !== null && v !== undefined && v !== false && v !== "";
  }).length;

  return (
    <div className="flex flex-col gap-5">
      <p className="-mt-1">Toca lo que tiene. Lo que no marques queda como «no sé», no como «no».</p>
      {groupBy(definitions, (d) => d.group).map(([group, defs]) => {
        const toggles = defs.filter((d) => d.type === "boolean");
        const others = defs.filter((d) => d.type !== "boolean");
        return (
          <div key={group} className="flex flex-col gap-3">
            {toggles.length ? (
              <fieldset className="flex flex-col gap-2">
                <legend className="mb-2 font-serif text-xl font-semibold">{GROUP_LABELS[group] ?? capitalize(group)}</legend>
                <div className="flex flex-wrap gap-2">
                  {toggles.map((def) => {
                    const on = values[def.key] === true;
                    return (
                      <button
                        key={def.key}
                        type="button"
                        aria-pressed={on}
                        onClick={() => set(def.key, on ? null : true)}
                        className={`inline-flex min-h-12 items-center gap-2 rounded-full border-[1.5px] pl-3 pr-4 font-extrabold transition-colors ${
                          on ? "border-forest bg-forest text-paper" : "border-latte bg-card text-ink"
                        }`}
                      >
                        <AttributeIcon attributeKey={def.key} />
                        {def.label}
                      </button>
                    );
                  })}
                </div>
              </fieldset>
            ) : null}
            {others.map((def) => (
              <OtherAttribute key={def.key} def={def} value={values[def.key] ?? null} onChange={(v) => set(def.key, v)} />
            ))}
          </div>
        );
      })}
      <SheetFooter>
        <Button disabled={pending} onClick={() => run(() => saveCafeAttributes(cafeId, values), () => sheet?.done("Atributos guardados"))}>
          {pending ? "Guardando..." : marked ? `Guardar (${marked} ${marked === 1 ? "marcado" : "marcados"})` : "Guardar"}
        </Button>
        {result && !result.ok ? <StatusMessage ok={false}>{result.error}</StatusMessage> : null}
      </SheetFooter>
    </div>
  );
}

function OtherAttribute({
  def,
  value,
  onChange,
}: {
  def: AttributeDefinition;
  value: AttributesInput[string];
  onChange: (value: AttributesInput[string]) => void;
}) {
  const id = `attr-${def.key}`;
  if (def.type === "enum" && def.options?.length) {
    return (
      <Segmented
        label={def.label}
        allowEmpty
        options={def.options.map((o) => ({ value: o, label: capitalize(o) }))}
        value={typeof value === "string" ? value : ""}
        onChange={(v) => onChange(v || null)}
        size={def.options.length > 3 ? "sm" : "md"}
      />
    );
  }
  if (def.type === "number") {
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
  }
  return (
    <Field label={def.label} htmlFor={id}>
      <TextInput id={id} value={typeof value === "string" ? value : ""} onChange={(e) => onChange(e.target.value || null)} />
    </Field>
  );
}
