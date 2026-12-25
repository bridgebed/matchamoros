import type { ComponentProps } from "react";
import { AppLink } from "./app-link";
import { BackIcon } from "./icons";

/** Botón "← Algo" arriba del encabezado; `iconOnly` lo deja redondo, para flotar sobre una foto. */
export function BackLink({ label, iconOnly = false, ...props }: ComponentProps<typeof AppLink> & { label: string; iconOnly?: boolean }) {
  return (
    <AppLink
      slide="prev"
      {...props}
      className={
        iconOnly
          ? "flex size-11 items-center justify-center rounded-full bg-card text-ink shadow-soft"
          : "mb-4 inline-flex min-h-11 items-center gap-1.5 self-start rounded-full bg-card pl-2.5 pr-4 text-sm font-extrabold text-forest shadow-soft"
      }
    >
      <BackIcon size={20} />
      <span className={iconOnly ? "sr-only" : undefined}>{label}</span>
    </AppLink>
  );
}
