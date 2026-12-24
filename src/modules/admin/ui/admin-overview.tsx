import Link from "next/link";
import type { ReactNode } from "react";
import type { LocalMoment } from "@/modules/cafes/domain";
import { describeWhen, scheduleHappenings } from "@/modules/happenings/domain";
import { NamedIcon } from "@/shared/ui/named-icon";
import { ChevronIcon, DownloadIcon, InstagramIcon, ListIcon, PlusIcon, SlidersIcon } from "@/shared/ui/icons";
import { Card } from "@/shared/ui/page-shell";
import { pendingWork, type AdminCafe } from "../domain/catalog";

const Shortcut = ({ href, icon, children }: { href: string; icon: ReactNode; children: ReactNode }) => (
  <Link href={href} className="flex min-h-24 flex-col justify-between gap-2 rounded-3xl bg-card p-4 font-extrabold text-ink shadow-soft">
    <span className="text-forest">{icon}</span>
    {children}
  </Link>
);

const Stat = ({ value, label }: { value: number; label: string }) => (
  <div className="flex flex-col-reverse rounded-3xl bg-leaf p-4">
    <dt className="text-sm font-bold text-forest">{label}</dt>
    <dd className="font-serif text-3xl font-semibold leading-none">{value}</dd>
  </div>
);

/** Inicio del panel: atajos, qué hay publicado, qué falta y qué se puede anunciar. */
export function AdminOverview({ cafes, now }: { cafes: AdminCafe[]; now: LocalMoment }) {
  const published = cafes.filter((c) => c.isPublished);
  const pending = pendingWork(cafes);
  const current = scheduleHappenings(
    published.flatMap((cafe) => cafe.happenings.map((h) => ({ ...h, cafe }))),
    now,
  );

  return (
    <>
      <Link href="/diario/admin/posts" className="flex min-h-20 items-center gap-4 rounded-3xl bg-forest p-4 text-paper shadow-soft">
        <InstagramIcon size={28} />
        <span className="flex-1">
          <span className="block font-serif text-xl font-semibold">Crear posts</span>
          <span className="text-sm">Carruseles, historias, promos y listas</span>
        </span>
        <ChevronIcon size={20} />
      </Link>
      <nav aria-label="Catálogo" className="grid grid-cols-2 gap-2">
        <Shortcut href="/diario/cafeterias" icon={<ListIcon />}>
          Cafeterías
        </Shortcut>
        <Shortcut href="/diario/cafeterias/nueva" icon={<PlusIcon />}>
          Registrar
        </Shortcut>
        <Shortcut href="/diario/cafeterias/importar" icon={<DownloadIcon />}>
          Importar
        </Shortcut>
        <Shortcut href="/diario/admin/catalogos" icon={<SlidersIcon />}>
          Catálogos
        </Shortcut>
      </nav>

      <dl className="grid grid-cols-3 gap-2">
        <Stat value={published.length} label="públicas" />
        <Stat value={cafes.length - published.length} label="ocultas" />
        <Stat value={current.length} label="promos y eventos" />
      </dl>

      <section aria-labelledby="pendientes" className="flex flex-col gap-2">
        <h2 id="pendientes" className="mt-2 font-serif text-xl font-semibold">
          Por completar
        </h2>
        {pending.length === 0 ? (
          <Card>Todas tus cafeterías públicas están completas.</Card>
        ) : (
          pending.map((group) => (
            <details key={group.key} className="group rounded-3xl bg-card shadow-soft">
              <summary className="flex min-h-16 cursor-pointer list-none items-center gap-3 p-4 [&::-webkit-details-marker]:hidden">
                <span className="flex-1">
                  <span className="block font-extrabold">{group.title}</span>
                  <span className="text-sm text-forest">{group.hint}</span>
                </span>
                <span className="rounded-full bg-clay/25 px-3 py-1 font-extrabold text-clay-ink">{group.cafes.length}</span>
                <ChevronIcon size={18} className="shrink-0 text-forest transition-transform group-open:rotate-90" />
              </summary>
              <ul className="border-t border-cream px-4 pb-2">
                {group.cafes.map((cafe) => (
                  <li key={cafe.id}>
                    <Link href={`/diario/cafeterias/${cafe.id}`} className="flex min-h-11 items-center font-bold text-forest underline">
                      {cafe.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </details>
          ))
        )}
      </section>

      <section aria-labelledby="vigentes" className="flex flex-col gap-2">
        <h2 id="vigentes" className="mt-2 font-serif text-xl font-semibold">
          Para anunciar
        </h2>
        {current.length === 0 ? (
          <Card>No hay promos ni eventos vigentes. Se agregan en la ficha de cada cafetería.</Card>
        ) : (
          current.map(({ happening: h, status }) => (
            <div key={h.id} className="flex items-center gap-3 rounded-3xl bg-card p-4 shadow-soft">
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-bold text-forest">
                  <NamedIcon icon={h.kind.icon} size={16} className="mr-1 inline-block align-[-3px]" /> {h.cafe.name}
                </span>
                <span className="block font-extrabold">{h.title}</span>
                <span className="text-sm text-forest">{describeWhen(h, status, now)}</span>
              </span>
              <Link
                href={`/diario/admin/posts?cafe=${h.cafe.id}&promo=${h.id}`}
                aria-label={`Crear post de ${h.title}`}
                className="flex min-h-11 shrink-0 items-center rounded-full bg-forest px-3.5 text-sm font-extrabold text-paper"
              >
                Crear post
              </Link>
            </div>
          ))
        )}
      </section>
    </>
  );
}
