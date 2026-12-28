"use client";

import Image from "next/image";
import { usePathname } from "next/navigation";
import { APP_NAME } from "@/shared/lib/config";
import { AppLink } from "./app-link";
import { BookIcon, CompassIcon, PinIcon, TicketIcon } from "./icons";

const NAV_ITEMS = [
  { href: "/", label: "Descubrir", Icon: CompassIcon },
  { href: "/directorio", label: "Directorio", Icon: PinIcon },
  { href: "/tarjetas", label: "Tarjetas", Icon: TicketIcon },
  { href: "/diario", label: "Diario", Icon: BookIcon },
] as const;

/** Pantallas que son parte de una sección aunque su dirección empiece distinto: las fichas públicas y entrar al diario. */
const ALSO_IN: Record<string, readonly string[]> = { "/directorio": ["/c"], "/diario": ["/login", "/auth"] };

const isActive = (pathname: string, href: string) =>
  href === "/" ? pathname === "/" : [href, ...(ALSO_IN[href] ?? [])].some((base) => `${pathname}/`.startsWith(`${base}/`));

/**
 * Navegación principal: barra inferior en el celular y barra superior en pantallas grandes.
 * Vive en el layout raíz para que no se vuelva a crear en cada página y la pastilla pueda deslizarse.
 */
export function BottomNav() {
  const pathname = usePathname();
  // Vercel regenera la portada como "/index". Sin esto, su HTML llega sin sección elegida y, como
  // React no corrige las clases al hidratar, la pastilla se queda invisible en todas las pantallas.
  return <NavBar pathname={pathname === "/index" ? "/" : pathname} />;
}

/**
 * Sin `pathname` (mientras se prerenderiza una ruta dinámica) no resalta ninguna sección.
 * En el celular es una pastilla flotante abajo; desde `lg` es una barra arriba con el logo.
 */
export function NavBar({ pathname }: { pathname: string | null }) {
  const items = NAV_ITEMS.map((item) => ({ ...item, active: pathname !== null && isActive(pathname, item.href) }));
  const activeIndex = items.findIndex((item) => item.active);
  /** El contenido entra del lado de la sección elegida, igual que la pastilla. */
  const slideFor = (index: number) => (index < activeIndex ? "prev" : "next");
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
              <AppLink
                href={href}
                slide={slideFor(index)}
                aria-current={active ? "page" : undefined}
                className={`flex min-h-12 flex-col items-center justify-center rounded-full text-xs font-extrabold transition duration-300 ${active ? "text-ink" : "text-leaf"}`}
              >
                <Icon size={22} />
                {label}
              </AppLink>
            </li>
          ))}
        </ul>
      </nav>
      <header className="vt-encabezado fixed inset-x-0 top-0 z-30 hidden h-16 border-b border-latte/60 bg-paper/95 backdrop-blur lg:block">
        <div className="mx-auto flex h-full max-w-7xl items-center gap-3 px-6">
          <AppLink href="/" className="flex flex-1 items-center gap-3">
            <Image src="/brand/logo.png" alt="" width={40} height={40} className="rounded-full" />
            <span className="font-serif text-xl font-semibold">{APP_NAME}</span>
          </AppLink>
          <nav aria-label="Principal">
            <ul className="flex gap-1">
              {items.map(({ href, label, active }, index) => (
                <li key={href}>
                  <AppLink
                    href={href}
                slide={slideFor(index)}
                    aria-current={active ? "page" : undefined}
                    className={`flex min-h-11 items-center rounded-full px-4 font-bold transition ${active ? "bg-forest text-paper" : "text-ink hover:bg-cream"}`}
                  >
                    {label}
                  </AppLink>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </header>
    </>
  );
}
