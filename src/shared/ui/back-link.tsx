import Link from "next/link";
import type { ComponentProps } from "react";
import { BackIcon } from "./icons";

/** Botón "← Algo" arriba del encabezado; `iconOnly` lo deja redondo, para flotar sobre una foto. */
export function BackLink({ label, iconOnly = false, ...props }: ComponentProps<typeof Link> & { label: string; iconOnly?: boolean }) {
  return (
    <Link
      {...props}
      className={
        iconOnly
          ? "flex size-11 items-center justify-center rounded-full bg-card text-ink shadow-soft"
          : "mb-4 inline-flex min-h-11 items-center gap-1.5 self-start rounded-full bg-card pl-2.5 pr-4 text-sm font-extrabold text-forest shadow-soft"
      }
    >
      <BackIcon size={20} />
      <span className={iconOnly ? "sr-only" : undefined}>{label}</span>
    </Link>
  );
}
