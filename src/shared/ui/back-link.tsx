import Link from "next/link";
import type { ComponentProps } from "react";
import { BackIcon } from "./icons";

/** Botón "← Algo" arriba del encabezado. */
export function BackLink({ label, ...props }: ComponentProps<typeof Link> & { label: string }) {
  return (
    <Link
      {...props}
      className="mb-4 inline-flex min-h-11 items-center gap-1.5 self-start rounded-full bg-card pl-2.5 pr-4 text-sm font-extrabold text-forest shadow-soft"
    >
      <BackIcon size={20} />
      {label}
    </Link>
  );
}
