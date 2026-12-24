"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { APP_NAME } from "@/shared/lib/config";
import { BookIcon, CompassIcon, PinIcon, TicketIcon } from "./icons";

const NAV_ITEMS = [
  { href: "/", label: "Descubrir", Icon: CompassIcon },
  { href: "/directorio", label: "Directorio", Icon: PinIcon },
  { href: "/tarjetas", label: "Tarjetas", Icon: TicketIcon },
  { href: "/diario", label: "Diario", Icon: BookIcon },
] as const;

const isActive = (pathname: string, href: string) =>
  href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);

/** Navegación principal: barra inferior en el celular y barra superior en pantallas grandes. */
export function BottomNav() {
  return <NavBar pathname={usePathname()} />;
}

/**
 * Sin `pathname` (mientras se prerenderiza una ruta dinámica) no resalta ninguna sección.
 * En el celular es una pastilla flotante abajo; desde `lg` es una barra arriba con el logo.
 */
export function NavBar({ pathname }: { pathname: string | null }) {
  const items = NAV_ITEMS.map((item) => ({ ...item, active: pathname !== null && isActive(pathname, item.href) }));
  return (
    <>
      <nav
        aria-label="Principal"
        className="fixed inset-x-0 bottom-0 z-30 px-4 pb-[max(1rem,env(safe-area-inset-bottom))] lg:hidden"
      >
        <ul className="mx-auto flex h-16 max-w-md items-center justify-around rounded-full bg-forest px-2 shadow-[0_10px_24px_rgb(47_69_53/0.3)]">
          {items.map(({ href, label, Icon, active }) => (
            <li key={href}>
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={
                  active
                    ? "flex min-h-11 items-center gap-1.5 rounded-full bg-paper px-3.5 text-sm font-extrabold text-ink"
                    : "flex min-h-11 min-w-14 flex-col items-center justify-center text-xs font-bold text-leaf"
                }
              >
                <Icon size={active ? 20 : 22} />
                {label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <header className="fixed inset-x-0 top-0 z-30 hidden h-16 border-b border-latte/60 bg-paper/95 backdrop-blur lg:block">
        <div className="mx-auto flex h-full max-w-7xl items-center gap-3 px-6">
          <Link href="/" className="flex flex-1 items-center gap-3">
            <Image src="/brand/logo.png" alt="" width={40} height={40} className="rounded-full" />
            <span className="font-serif text-xl font-semibold">{APP_NAME}</span>
          </Link>
          <nav aria-label="Principal">
            <ul className="flex gap-1">
              {items.map(({ href, label, active }) => (
                <li key={href}>
                  <Link
                    href={href}
                    aria-current={active ? "page" : undefined}
                    className={`flex min-h-11 items-center rounded-full px-4 font-bold ${active ? "bg-forest text-paper" : "text-ink hover:bg-cream"}`}
                  >
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </header>
    </>
  );
}
