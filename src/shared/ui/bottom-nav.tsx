"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookIcon, HomeIcon, PinIcon } from "./icons";

const NAV_ITEMS = [
  { href: "/", label: "Inicio", Icon: HomeIcon },
  { href: "/directorio", label: "Directorio", Icon: PinIcon },
  { href: "/diario", label: "Diario", Icon: BookIcon },
] as const;

const isActive = (pathname: string, href: string) =>
  href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);

/** Barra inferior flotante en forma de pastilla. La sección actual se resalta en crema. */
export function BottomNav() {
  const pathname = usePathname();
  return (
    <nav
      aria-label="Principal"
      className="fixed inset-x-0 bottom-0 z-20 px-4 pb-[max(1rem,env(safe-area-inset-bottom))]"
    >
      <ul className="mx-auto flex h-16 max-w-md items-center justify-around rounded-full bg-forest px-2 shadow-[0_10px_24px_rgb(47_69_53/0.3)]">
        {NAV_ITEMS.map(({ href, label, Icon }) => {
          const active = isActive(pathname, href);
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={
                  active
                    ? "flex min-h-11 items-center gap-1.5 rounded-full bg-paper px-4 text-sm font-extrabold text-ink"
                    : "flex min-h-11 min-w-16 flex-col items-center justify-center text-xs font-bold text-leaf"
                }
              >
                <Icon size={active ? 20 : 22} />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
