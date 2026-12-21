"use client";

import { useActionState, useState } from "react";
import { sendMagicLink, signInWithPassword, verifyOtpCode, type FormState } from "../actions/auth-actions";

const inputClass = "min-h-12 rounded-2xl border border-latte bg-card px-4 text-base";
const buttonClass = "min-h-12 rounded-2xl bg-forest font-semibold text-paper disabled:opacity-60";
const linkClass = "min-h-11 text-left font-semibold text-forest underline";
const idle: FormState = { status: "idle" };

function Message({ state }: { state: FormState }) {
  if (!state.message) return null;
  return (
    <p role="status" className={state.status === "error" ? "text-red-700" : "text-matcha"}>
      {state.message}
    </p>
  );
}

/** Correo y contraseña; el código por correo queda como respaldo. */
export function LoginForm({ next }: { next?: string }) {
  const [mode, setMode] = useState<"password" | "code">("password");
  return mode === "password" ? (
    <PasswordForm next={next} onForgot={() => setMode("code")} />
  ) : (
    <EmailCodeFlow next={next} onBack={() => setMode("password")} />
  );
}

function PasswordForm({ next, onForgot }: { next?: string; onForgot: () => void }) {
  const [state, action, pending] = useActionState(signInWithPassword, idle);
  return (
    <form action={action} className="flex flex-col gap-3">
      <label htmlFor="email" className="font-semibold">
        Correo
      </label>
      <input id="email" name="email" type="email" autoComplete="username" required defaultValue={state.email} className={inputClass} />
      <label htmlFor="password" className="font-semibold">
        Contraseña
      </label>
      <input id="password" name="password" type="password" autoComplete="current-password" required className={inputClass} />
      {next ? <input type="hidden" name="next" value={next} /> : null}
      <button type="submit" disabled={pending} className={buttonClass}>
        {pending ? "Entrando..." : "Entrar"}
      </button>
      <Message state={state} />
      <button type="button" onClick={onForgot} className={linkClass}>
        ¿Olvidaste tu contraseña? Entra con un código por correo
      </button>
    </form>
  );
}

function EmailCodeFlow({ next, onBack }: { next?: string; onBack: () => void }) {
  const [sent, sendAction, sending] = useActionState(sendMagicLink, idle);
  const [verified, verifyAction, verifying] = useActionState(verifyOtpCode, idle);

  return (
    <div className="flex flex-col gap-6">
      <form action={sendAction} className="flex flex-col gap-3">
        <label htmlFor="otp-email" className="font-semibold">
          Correo
        </label>
        <input id="otp-email" name="email" type="email" autoComplete="email" required defaultValue={sent.email} className={inputClass} />
        <button type="submit" disabled={sending} className={buttonClass}>
          {sending ? "Enviando..." : sent.status === "sent" ? "Reenviar código" : "Enviarme un código"}
        </button>
        <Message state={sent} />
      </form>

      {sent.status === "sent" && sent.email ? (
        <form action={verifyAction} className="flex flex-col gap-3 border-t border-latte pt-4">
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
          <input type="hidden" name="email" value={sent.email} />
          {next ? <input type="hidden" name="next" value={next} /> : null}
          <button type="submit" disabled={verifying} className={buttonClass}>
            {verifying ? "Verificando..." : "Entrar con el código"}
          </button>
          <Message state={verified} />
        </form>
      ) : null}

      <button type="button" onClick={onBack} className={linkClass}>
        ← Entrar con contraseña
      </button>
    </div>
  );
}
