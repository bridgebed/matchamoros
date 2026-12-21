"use client";

import { useActionState } from "react";
import { updatePassword, type FormState } from "../actions/auth-actions";

const inputClass = "min-h-12 rounded-2xl border border-latte bg-card px-4 text-base";

export function PasswordForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(updatePassword, { status: "idle" });
  return (
    <form action={action} className="flex flex-col gap-3">
      <label htmlFor="new-password" className="font-semibold">
        Contraseña nueva
      </label>
      <input id="new-password" name="password" type="password" autoComplete="new-password" minLength={8} required className={inputClass} />
      <label htmlFor="confirm-password" className="font-semibold">
        Repítela
      </label>
      <input id="confirm-password" name="confirm" type="password" autoComplete="new-password" minLength={8} required className={inputClass} />
      <button type="submit" disabled={pending} className="min-h-12 rounded-2xl bg-forest font-semibold text-paper disabled:opacity-60">
        {pending ? "Guardando..." : "Guardar contraseña"}
      </button>
      {state.message ? (
        <p role="status" className={state.status === "error" ? "text-red-700" : "text-matcha"}>
          {state.message}
        </p>
      ) : null}
    </form>
  );
}
