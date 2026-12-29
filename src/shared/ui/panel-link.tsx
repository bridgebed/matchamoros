import { AppLink } from "./app-link";
import { ChevronIcon } from "./icons";

/** Renglón del panel que abre su propia pantalla; `count` resalta lo que espera revisión. */
export function PanelLink({ href, title, summary, count, onClick }: { href: string; title: string; summary: string; count?: number | null; onClick?: () => void }) {
  return (
    <AppLink href={href} onClick={onClick} className="flex min-h-16 items-center gap-3 rounded-3xl bg-card p-4 shadow-soft">
      <span className="flex-1">
        <span className="block font-extrabold">{title}</span>
        <span className="text-sm text-forest">{summary}</span>
      </span>
      {count ? <span className="rounded-full bg-clay/25 px-3 py-1 font-extrabold text-clay-ink">{count}</span> : null}
      <ChevronIcon size={18} className="shrink-0 text-forest" />
    </AppLink>
  );
}
