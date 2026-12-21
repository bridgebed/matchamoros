import Image from "next/image";
import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { APP_NAME } from "@/shared/lib/config";
import { BottomNav, NavBar } from "./bottom-nav";
import { BackIcon } from "./icons";

/**
 * Marco común de las pantallas: logo, encabezado, contenido centrado y barra flotante.
 * `eyebrow` reemplaza el nombre de la app arriba del título (p. ej. un saludo).
 * `back` muestra un botón para regresar en lugar del logo.
 */
export function PageShell({
  title,
  eyebrow,
  back,
  children,
}: {
  title: string;
  eyebrow?: ReactNode;
  back?: { href: string; label: string };
  children: ReactNode;
}) {
  return (
    <div className="mx-auto flex w-full max-w-md flex-1 flex-col px-5 pb-32 pt-[max(1.5rem,env(safe-area-inset-top))]">
      {back ? <BackLink {...back} /> : null}
      <header className="mb-6 flex items-center gap-3">
        {back ? null : (
          <Link href="/" className="shrink-0" aria-label={`${APP_NAME}, inicio`}>
            <Image src="/brand/logo.png" alt="" width={48} height={48} className="rounded-full" priority />
          </Link>
        )}
        <div className="min-w-0">
          <p className="text-sm font-bold text-matcha">{eyebrow ?? APP_NAME}</p>
          <h1 className="font-serif text-3xl font-semibold leading-tight text-ink">{title}</h1>
        </div>
      </header>
      <main className="flex flex-1 flex-col gap-4">{children}</main>
      {/* La ruta actual solo se conoce al pedir la página: en rutas dinámicas llega después. */}
      <Suspense fallback={<NavBar pathname={null} />}>
        <BottomNav />
      </Suspense>
    </div>
  );
}

function BackLink({ href, label }: { href: string; label: string }) {
  return (
    <Link
      href={href}
      className="mb-4 inline-flex min-h-11 items-center gap-1.5 self-start rounded-full bg-card pl-2.5 pr-4 text-sm font-extrabold text-forest shadow-soft"
    >
      <BackIcon size={20} />
      {label}
    </Link>
  );
}

/** Tarjeta tipo página de diario. */
export function Card({ children }: { children: ReactNode }) {
  return <section className="rounded-3xl bg-card p-5 shadow-soft">{children}</section>;
}
