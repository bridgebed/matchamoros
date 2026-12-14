"use client";

import { useActionState } from "react";
import { sendMagicLink, type MagicLinkState } from "../actions/auth-actions";

const initialState: MagicLinkState = { status: "idle" };

export function LoginForm({ next }: { next?: string }) {
  const [state, action, pending] = useActionState(sendMagicLink, initialState);

  return (
    <form action={action} className="flex flex-col gap-3">
      <label htmlFor="email" className="font-semibold">Correo</label>
      <input
        id="email"
        name="email"
        type="email"
        autoComplete="email"
        required
        className="min-h-12 rounded-xl border border-latte bg-white px-4 text-base"
      />
      {next ? <input type="hidden" name="next" value={next} /> : null}
      <button
        type="submit"
        disabled={pending}
        className="min-h-12 rounded-xl bg-coffee font-semibold text-paper disabled:opacity-60"
      >
        {pending ? "Enviando..." : "Enviarme un enlace"}
      </button>
      {state.message ? (
        <p role="status" className={state.status === "error" ? "text-red-700" : "text-matcha"}>
          {state.message}
        </p>
      ) : null}
    </form>
  );
}
