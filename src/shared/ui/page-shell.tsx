import Link from "next/link";
import type { ReactNode } from "react";
import { APP_NAME } from "@/shared/lib/config";

/** Marco común de las pantallas: encabezado, contenido centrado y navegación inferior. */
export function PageShell({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="mx-auto flex w-full max-w-md flex-1 flex-col px-5 pb-24 pt-[max(1.5rem,env(safe-area-inset-top))]">
      <header className="mb-6">
        <p className="text-sm font-semibold uppercase tracking-widest text-matcha">{APP_NAME}</p>
        <h1 className="font-serif text-3xl text-espresso">{title}</h1>
      </header>
      <main className="flex flex-1 flex-col gap-4">{children}</main>
      <BottomNav />
    </div>
  );
}

const NAV_ITEMS = [
  { href: "/", label: "Inicio" },
  { href: "/directorio", label: "Directorio" },
  { href: "/diario", label: "Diario" },
] as const;

function BottomNav() {
  return (
    <nav
      aria-label="Principal"
      className="fixed inset-x-0 bottom-0 border-t border-latte bg-cream/95 pb-[env(safe-area-inset-bottom)] backdrop-blur"
    >
      <ul className="mx-auto flex max-w-md justify-around">
        {NAV_ITEMS.map((item) => (
          <li key={item.href}>
            <Link href={item.href} className="flex min-h-12 min-w-20 items-center justify-center px-3 text-sm font-semibold text-coffee">
              {item.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** Tarjeta tipo página de diario. */
export function Card({ children }: { children: ReactNode }) {
  return <section className="rounded-2xl border border-latte bg-white/70 p-5 shadow-sm">{children}</section>;
}
