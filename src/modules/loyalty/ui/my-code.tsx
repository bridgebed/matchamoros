"use client";

import { useRouter } from "next/navigation";
import { useEffect, useEffectEvent, useState } from "react";
import { RepositoryError } from "@/shared/lib/errors";
import { fetchMyCode } from "../data/code-client";
import { formatCode, formatCountdown, type CustomerCode } from "../domain";
import { QrCode } from "./qr-code";

const POLL_MS = 4000;
const LIFETIME_MS = 5 * 60_000;

/**
 * Código que lee el mostrador. Mientras está a la vista pregunta si ya lo atendieron
 * (cambia `lastActivity`) y entonces regresa a la tarjeta con el sello puesto.
 */
export function MyCode({ slug }: { slug: string }) {
  const router = useRouter();
  const [code, setCode] = useState<CustomerCode | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());

  const load = useEffectEvent(async () => {
    try {
      const next = await fetchMyCode();
      if (code && next.lastActivity !== code.lastActivity) {
        router.replace(`/tarjetas/${slug}?sello=1`);
        router.refresh(); // sin esto puede salir la tarjeta como estaba antes del sello
        return;
      }
      setCode(next);
      setError(null);
    } catch (e) {
      setError(e instanceof RepositoryError ? e.message : "Necesitas señal para mostrar tu código.");
    }
  });

  useEffect(() => {
    const first = setTimeout(() => void load(), 0);
    const poll = setInterval(() => {
      if (document.visibilityState === "visible") void load();
    }, POLL_MS);
    const tick = setInterval(() => setNow(Date.now()), 1000);
    const onVisible = () => {
      if (document.visibilityState === "visible") void load();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      // Next conserva la pantalla oculta al salir: al volver debe empezar de cero, no comparar con lo de antes.
      setCode(null);
      clearTimeout(first);
      clearInterval(poll);
      clearInterval(tick);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);

  if (!code) {
    return error ? (
      <p role="alert" className="rounded-3xl bg-card p-5 shadow-soft">
        {error}
      </p>
    ) : (
      <div role="status" className="h-96 animate-pulse rounded-[1.75rem] bg-card">
        <span className="sr-only">Preparando tu código...</span>
      </div>
    );
  }

  const left = Math.min(LIFETIME_MS, Date.parse(code.expiresAt) - now); // el reloj del celular puede ir atrasado
  return (
    <>
      <section className="flex flex-col items-center gap-5 rounded-[1.75rem] bg-card px-5 py-7 shadow-soft">
        <p className="text-lg font-extrabold">Enséñaselo a quien te atiende</p>
        <QrCode text={code.code} label="Código QR de tu tarjeta" className="w-60" />
        <div className="text-center">
          <p className="text-sm text-forest">O díctale estas letras</p>
          <p className="text-4xl font-extrabold tracking-[0.12em]">{formatCode(code.code)}</p>
        </div>
      </section>
      <div className="flex flex-col gap-2">
        <div aria-hidden className="h-2 overflow-hidden rounded-full bg-latte">
          <div className="h-full rounded-full bg-forest" style={{ width: `${Math.max(0, (left / LIFETIME_MS) * 100)}%` }} />
        </div>
        <p className="text-center text-sm">Cambia en {formatCountdown(left)} y sirve una sola vez.</p>
        {error ? (
          <p role="alert" className="text-center text-sm text-clay-deep">
            Sin señal: tu código sigue sirviendo hasta que cambie.
          </p>
        ) : (
          <p className="text-center text-sm text-forest">En cuanto te pongan el sello, aparece aquí solo.</p>
        )}
      </div>
    </>
  );
}
