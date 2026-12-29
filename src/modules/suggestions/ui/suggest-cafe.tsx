"use client";

import { useId, useState } from "react";
import { Button, Field, StatusMessage, TextInput } from "@/shared/ui/form";
import { SheetFooter } from "@/shared/ui/sheet";
import { useActionFeedback } from "@/shared/ui/use-action-feedback";
import { suggestCafe } from "../actions/suggestion-actions";
import { MAX_NEW_CAFE_TEXT, type NewCafeInput } from "../domain/new-cafe";
import type { SuggestionReceipt } from "../domain/suggestion";
import { SuggestionSheet } from "./suggestion-sheet";

/** Botón del directorio para sugerir una cafetería que falta. `search` es lo que se buscó sin encontrar nada. No pide cuenta. */
export function SuggestCafe({ search = "" }: { search?: string }) {
  return (
    <SuggestionSheet
      label="¿Falta una cafetería? Sugiérela"
      hint="Dinos cómo se llama y por dónde está."
      title="Sugiere una cafetería"
      thanks="La revisamos antes de agregarla al directorio."
    >
      {(onSent) => <NewCafeForm initialName={search} onSent={onSent} />}
    </SuggestionSheet>
  );
}

function NewCafeForm({ initialName, onSent }: { initialName: string; onSent: (receipt: SuggestionReceipt) => void }) {
  const id = useId();
  const [values, setValues] = useState<NewCafeInput>({ name: initialName.slice(0, MAX_NEW_CAFE_TEXT), area: "", instagram: "" });
  const { pending, result, run } = useActionFeedback<SuggestionReceipt>();
  const errors = result && !result.ok ? result.fieldErrors : undefined;
  const input = (key: keyof NewCafeInput) => ({
    id: `${id}-${key}`,
    value: values[key],
    autoComplete: "off",
    onChange: (e: { target: { value: string } }) => setValues({ ...values, [key]: e.target.value }),
  });
  return (
    <form
      noValidate
      className="flex flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        run(() => suggestCafe(values), onSent);
      }}
    >
      <Field label="¿Cómo se llama?" htmlFor={`${id}-name`} errors={errors?.name}>
        <TextInput {...input("name")} maxLength={MAX_NEW_CAFE_TEXT} />
      </Field>
      <Field label="¿Por dónde está?" htmlFor={`${id}-area`} errors={errors?.area}>
        <TextInput {...input("area")} maxLength={MAX_NEW_CAFE_TEXT} placeholder="Colonia, calle o qué hay cerca" />
      </Field>
      <Field label="Su Instagram (opcional)" htmlFor={`${id}-instagram`} hint="Es anónimo: no guardamos quién la sugirió." errors={errors?.instagram}>
        <TextInput {...input("instagram")} maxLength={200} autoCapitalize="none" spellCheck={false} placeholder="@cafeteria" />
      </Field>
      {result && !result.ok && !errors ? <StatusMessage ok={false}>{result.error}</StatusMessage> : null}
      <SheetFooter>
        <Button type="submit" disabled={pending}>
          {pending ? "Enviando..." : "Enviar"}
        </Button>
      </SheetFooter>
    </form>
  );
}
