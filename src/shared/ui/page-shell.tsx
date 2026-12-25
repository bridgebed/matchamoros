import Image from "next/image";
import Link from "next/link";
import { isValidElement, Suspense, useId, type ReactElement, type ReactNode } from "react";
import { APP_NAME } from "@/shared/lib/config";
import { BackLink } from "./back-link";
import { BottomNav, NavBar } from "./bottom-nav";

/**
 * Marco común de las pantallas: logo, encabezado, contenido centrado y barra flotante.
 * `eyebrow` reemplaza el nombre de la app arriba del título (p. ej. un saludo).
 * `back` muestra un botón para regresar en lugar del logo: un destino fijo o un
 * elemento propio (p. ej. uno que use el Atrás del navegador).
 * `aside` va a la derecha del título.
 * `wide` deja que la pantalla use todo el ancho en escritorio (directorio, Descubrir).
 */
export function PageShell({
  title,
  eyebrow,
  back,
  wide = false,
  aside,
  children,
}: {
  title: string;
  eyebrow?: ReactNode;
  back?: { href: string; label: string } | ReactElement;
  wide?: boolean;
  /** Algo a la derecha del título (p. ej. un interruptor). */
  aside?: ReactNode;
  children: ReactNode;
}) {
  return (
    <PageFrame wide={wide}>
      {back ? isValidElement(back) ? back : <BackLink href={back.href} label={back.label} /> : null}
      <header className="mb-6 flex items-center gap-3">
        {back ? null : (
          <Link href="/" className="shrink-0 lg:hidden" aria-label={`${APP_NAME}, inicio`}>
            <Image src="/brand/logo.png" alt="" width={48} height={48} className="rounded-full" priority />
          </Link>
        )}
        <div className="min-w-0 flex-1">
          <p className="text-sm font-bold text-matcha">{eyebrow ?? APP_NAME}</p>
          <h1 className="font-serif text-3xl font-semibold leading-tight text-ink">{title}</h1>
        </div>
        {aside ? <div className="shrink-0 self-start">{aside}</div> : null}
      </header>
      <main className="flex flex-1 flex-col gap-4">{children}</main>
    </PageFrame>
  );
}

/**
 * Solo el marco (ancho, márgenes y navegación), para pantallas con su propio encabezado.
 * `bleed` quita el margen de arriba en el celular, para que una portada llegue al borde.
 */
export function PageFrame({ wide = false, bleed = false, children }: { wide?: boolean; bleed?: boolean; children: ReactNode }) {
  return (
    <div
      className={`mx-auto flex w-full max-w-md flex-1 flex-col px-5 pb-32 lg:pb-12 lg:pt-24 ${bleed ? "" : "pt-[max(1.5rem,env(safe-area-inset-top))]"} ${wide ? "lg:max-w-7xl lg:px-6" : "lg:max-w-2xl"}`}
    >
      {children}
      {/* La ruta actual solo se conoce al pedir la página: en rutas dinámicas llega después. */}
      <Suspense fallback={<NavBar pathname={null} />}>
        <BottomNav />
      </Suspense>
    </div>
  );
}

/** Tarjeta tipo página de diario. */
export function Card({ children }: { children: ReactNode }) {
  return <section className="rounded-3xl bg-card p-5 shadow-soft">{children}</section>;
}

/** Grupo de renglones o tarjetas con su título. */
export function Section({ title, children }: { title: string; children: ReactNode }) {
  const id = useId();
  return (
    <section aria-labelledby={id} className="flex flex-col gap-2">
      <h2 id={id} className="mt-2 font-serif text-xl font-semibold">
        {title}
      </h2>
      {children}
    </section>
  );
}
