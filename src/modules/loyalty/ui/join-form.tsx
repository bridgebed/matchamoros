"use client";

import { useState } from "react";
import { Button, Field, StatusMessage, TextInput } from "@/shared/ui/form";
import { useActionFeedback } from "@/shared/ui/use-action-feedback";
import { joinProgram } from "../actions/customer-actions";

export function JoinForm({ cafeId, slug, initialName }: { cafeId: string; slug: string; initialName: string }) {
  const [name, setName] = useState(initialName);
  const { pending, result, run } = useActionFeedback();
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        run(() => joinProgram(cafeId, slug, name));
      }}
      className="flex flex-col gap-3 rounded-3xl bg-card p-5 shadow-soft"
    >
      <Field label="¿Cómo te llamas?" htmlFor="customer-name">
        <TextInput id="customer-name" value={name} onChange={(e) => setName(e.target.value)} autoComplete="given-name" maxLength={40} required />
      </Field>
      <Button type="submit" disabled={pending}>
        {pending ? "Creando tu tarjeta..." : "Quiero mi tarjeta"}
      </Button>
      {result && !result.ok ? <StatusMessage ok={false}>{result.error}</StatusMessage> : null}
      <p className="text-center text-sm text-forest">Sin contraseña. La cafetería solo ve tu nombre y tus sellos.</p>
    </form>
  );
}
