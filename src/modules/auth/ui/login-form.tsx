"use client";

import { useActionState } from "react";
import {
  sendMagicLink,
  verifyOtpCode,
  type MagicLinkState,
  type OtpCodeState,
} from "../actions/auth-actions";

const inputClass = "min-h-12 rounded-xl border border-latte bg-white px-4 text-base";
const buttonClass = "min-h-12 rounded-xl bg-coffee font-semibold text-paper disabled:opacity-60";

export function LoginForm({ next }: { next?: string }) {
  const [state, action, pending] = useActionState<MagicLinkState, FormData>(sendMagicLink, { status: "idle" });

  return (
    <div className="flex flex-col gap-6">
      <form action={action} className="flex flex-col gap-3">
        <label htmlFor="email" className="font-semibold">
          Correo
        </label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          required
          defaultValue={state.email}
          className={inputClass}
        />
        {next ? <input type="hidden" name="next" value={next} /> : null}
        <button type="submit" disabled={pending} className={buttonClass}>
          {pending ? "Enviando..." : state.status === "sent" ? "Reenviar" : "Enviarme un enlace"}
        </button>
        {state.message ? (
          <p role="status" className={state.status === "error" ? "text-red-700" : "text-matcha"}>
            {state.message}
          </p>
        ) : null}
      </form>
      {state.status === "sent" && state.email ? <OtpCodeForm email={state.email} next={next} /> : null}
    </div>
  );
}

function OtpCodeForm({ email, next }: { email: string; next?: string }) {
  const [state, action, pending] = useActionState<OtpCodeState, FormData>(verifyOtpCode, { status: "idle" });

  return (
    <form action={action} className="flex flex-col gap-3 border-t border-latte pt-4">
      <label htmlFor="token" className="font-semibold">
        Código del correo
      </label>
      <input
        id="token"
        name="token"
        inputMode="numeric"
        autoComplete="one-time-code"
        pattern="[0-9]*"
        maxLength={10}
        required
        className={`${inputClass} tracking-widest`}
      />
      <input type="hidden" name="email" value={email} />
      {next ? <input type="hidden" name="next" value={next} /> : null}
      <button type="submit" disabled={pending} className={buttonClass}>
        {pending ? "Verificando..." : "Entrar con el código"}
      </button>
      {state.message ? (
        <p role="status" className="text-red-700">
          {state.message}
        </p>
      ) : null}
    </form>
  );
}
