"use client";

import { useActionState } from "react";
import { Button, Field, StatusMessage, TextArea, TextInput } from "@/shared/ui/form";
import { requestAccess, type RequestState } from "../actions/auth-actions";

/** Pide acceso al diario. La cuenta queda en espera hasta que un administrador la apruebe. */
export function AccessRequestForm() {
  const [state, action, pending] = useActionState<RequestState, FormData>(requestAccess, { status: "idle" });
  const { values, fieldErrors: errors = {} } = state;

  if (state.status === "sent") return <StatusMessage ok>{state.message}</StatusMessage>;

  return (
    <form action={action} className="flex flex-col gap-4">
      <Field label="Tu nombre" htmlFor="name" errors={errors.name}>
        <TextInput id="name" name="name" autoComplete="name" maxLength={80} required defaultValue={values?.name} />
      </Field>
      <Field label="Correo" htmlFor="email" errors={errors.email}>
        <TextInput id="email" name="email" type="email" autoComplete="username" required defaultValue={values?.email} />
      </Field>
      <Field label="Crea una contraseña" htmlFor="password" hint="8 caracteres o más" errors={errors.password}>
        <TextInput id="password" name="password" type="password" autoComplete="new-password" minLength={8} maxLength={72} required />
      </Field>
      <Field label="Tu Instagram" htmlFor="instagram" hint="Opcional, para avisarte cuando tengas acceso" errors={errors.instagram}>
        <TextInput id="instagram" name="instagram" autoCapitalize="none" placeholder="@tu_usuario" defaultValue={values?.instagram} />
      </Field>
      <Field label="Cuéntame de ti" htmlFor="note" hint="Opcional. Si tienes una cafetería, dime cuál" errors={errors.note}>
        <TextArea id="note" name="note" maxLength={500} placeholder="¿Cuál es tu café favorito?" defaultValue={values?.note} />
      </Field>
      <div aria-hidden className="hidden">
        <label htmlFor="website">No llenes este campo</label>
        <input id="website" name="website" tabIndex={-1} autoComplete="off" />
      </div>
      {state.message ? <StatusMessage ok={false}>{state.message}</StatusMessage> : null}
      <Button type="submit" disabled={pending}>
        {pending ? "Enviando..." : "Solicitar acceso"}
      </Button>
    </form>
  );
}
