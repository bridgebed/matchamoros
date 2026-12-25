"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { APP_NAME } from "@/shared/lib/config";
import { canTransition, findVisible, transitionTo } from "@/shared/lib/view-transition";
import { BookIcon, CompassIcon, PinIcon, TicketIcon } from "./icons";

const NAV_ITEMS = [
  { href: "/", label: "Descubrir", Icon: CompassIcon },
  { href: "/directorio", label: "Directorio", Icon: PinIcon },
  { href: "/tarjetas", label: "Tarjetas", Icon: TicketIcon },
  { href: "/diario", label: "Diario", Icon: BookIcon },
] as const;

/** Las fichas públicas son parte del directorio. */
const isActive = (pathname: string, href: string) =>
  href === "/" ? pathname === "/" : `${pathname}/`.startsWith(`${href}/`) || (href === "/directorio" && pathname.startsWith("/c/"));

/**
 * Navegación principal: barra inferior en el celular y barra superior en pantallas grandes.
 * Vive en el layout raíz para que no se vuelva a crear en cada página y la pastilla pueda deslizarse.
 */
export function BottomNav() {
  return <NavBar pathname={usePathname()} />;
}

/**
 * Sin `pathname` (mientras se prerenderiza una ruta dinámica) no resalta ninguna sección.
 * En el celular es una pastilla flotante abajo; desde `lg` es una barra arriba con el logo.
 */
export function NavBar({ pathname }: { pathname: string | null }) {
  const items = NAV_ITEMS.map((item) => ({ ...item, active: pathname !== null && isActive(pathname, item.href) }));
  const activeIndex = items.findIndex((item) => item.active);
  const router = useRouter();

  /** El contenido entra del lado de la sección elegida, igual que la pastilla. */
  function slideTo(event: { preventDefault: () => void }, index: number) {
    if (activeIndex < 0 || index === activeIndex || !canTransition()) return;
    event.preventDefault();
    const { href } = NAV_ITEMS[index];
    transitionTo(
      () => router.push(href),
      () => findVisible(`nav a[href="${href}"][aria-current="page"]`) !== null,
      { slide: index > activeIndex ? "next" : "prev" },
    );
  }
  return (
    <>
      <nav
        aria-label="Principal"
        className="fixed inset-x-0 bottom-0 z-30 px-4 pb-[max(1rem,env(safe-area-inset-bottom))] lg:hidden"
      >
        <ul className="vt-barra relative mx-auto grid h-16 max-w-md grid-cols-4 items-center rounded-full bg-forest p-2 shadow-[0_10px_24px_rgb(47_69_53/0.3)]">
          {/* Pastilla de la sección actual: ocupa una columna y se desliza a la elegida. */}
          <li
            aria-hidden
            className={`absolute inset-y-2 left-2 w-[calc((100%-1rem)/4)] rounded-full bg-paper duration-300 ease-glide motion-safe:transition-[translate,opacity] ${activeIndex < 0 ? "opacity-0" : ""}`}
            style={{ translate: `${Math.max(0, activeIndex) * 100}%` }}
          />
          {items.map(({ href, label, Icon, active }, index) => (
            <li key={href} className="relative">
              <Link
                href={href}
                onNavigate={(event) => slideTo(event, index)}
                aria-current={active ? "page" : undefined}
                className={`flex min-h-12 flex-col items-center justify-center rounded-full text-xs font-extrabold transition duration-300 ${active ? "text-ink" : "text-leaf"}`}
              >
                <Icon size={22} />
                {label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <header className="vt-encabezado fixed inset-x-0 top-0 z-30 hidden h-16 border-b border-latte/60 bg-paper/95 backdrop-blur lg:block">
        <div className="mx-auto flex h-full max-w-7xl items-center gap-3 px-6">
          <Link href="/" className="flex flex-1 items-center gap-3">
            <Image src="/brand/logo.png" alt="" width={40} height={40} className="rounded-full" />
            <span className="font-serif text-xl font-semibold">{APP_NAME}</span>
          </Link>
          <nav aria-label="Principal">
            <ul className="flex gap-1">
              {items.map(({ href, label, active }, index) => (
                <li key={href}>
                  <Link
                    href={href}
                onNavigate={(event) => slideTo(event, index)}
                    aria-current={active ? "page" : undefined}
                    className={`flex min-h-11 items-center rounded-full px-4 font-bold transition ${active ? "bg-forest text-paper" : "text-ink hover:bg-cream"}`}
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
