import { Fragment, type ReactNode } from "react";
import { splitHighlights, type PageBlock } from "@/modules/cafe-style/domain";
import { DAY_NAME, describeSpecialDay, scheduleRows, specialDayLabel, upcomingSpecialDays, type LocalMoment } from "@/modules/cafes/domain";
import { HappeningTicket } from "@/modules/happenings";
import { scheduleHappenings, type ScheduledHappening } from "@/modules/happenings/domain";
import { priceLevelLabel } from "@/shared/lib/money";
import { groupBy } from "@/shared/lib/collections";
import { StarIcon } from "@/shared/ui/icons";
import { NamedIcon } from "@/shared/ui/named-icon";
import { Card } from "@/shared/ui/page-shell";
import { Photo } from "@/shared/ui/photo";
import { withMenuOn } from "../domain/menu";
import { describeOpenState, openState } from "../domain/status";
import type { DirectoryAttribute, DirectoryCafe, DirectoryCategory } from "../domain/types";
import { DirectionsButton } from "./directions-button";
import { OtherBranches } from "./other-branches";
import { ProfileHero } from "./profile-hero";
import { ProfileMenu, type MenuGroup } from "./profile-menu";
import { QuickActions } from "./quick-actions";
import { SectionTitle } from "./section-title";

/** Con cuántos días de anticipación se anuncian los horarios especiales. */
const SPECIAL_DAYS_HORIZON = 30;
/** La primera va a lo ancho y las demás en pares: con 7 no queda ninguna sola. */
const MAX_GALLERY = 7;

/** Ficha pública de una cafetería. `edit` es el menú de quien puede editarla, `notice` va arriba de todo, `loyalty` invita a su tarjeta de cliente frecuente, `journal` es la franja privada del diario y `suggest`, el botón para sugerir cambios. */
export function CafeProfile({
  cafe,
  branches,
  now,
  attributes,
  categories,
  back,
  edit,
  notice,
  loyalty,
  journal,
  suggest,
}: {
  cafe: DirectoryCafe;
  /** Las demás sucursales de su marca. */
  branches: DirectoryCafe[];
  now: LocalMoment;
  attributes: DirectoryAttribute[];
  categories: DirectoryCategory[];
  back: ReactNode;
  edit?: ReactNode;
  notice?: ReactNode;
  loyalty?: ReactNode;
  journal?: ReactNode;
  suggest?: ReactNode;
}) {
  const state = openState(cafe, now);
  const groups = menuGroups(withMenuOn(cafe, now.date), categories);
  const happenings = scheduleHappenings(cafe.happenings, now);
  const today = happenings.filter((h) => h.status.state !== "upcoming");
  const upcoming = happenings.filter((h) => h.status.state === "upcoming");
  const chips = attributes.flatMap((a) => {
    const value = cafe.attributes[a.key];
    if (a.type === "boolean") return value === true ? [{ key: a.key, icon: a.icon, text: a.label }] : [];
    return value === undefined || value === null || value === "" ? [] : [{ key: a.key, icon: a.icon, text: `${a.label}: ${String(value)}` }];
  });
  const { best, rest } = splitHighlights(chips, cafe.branding.highlights);
  const schedule = scheduleRows(cafe.hours);
  const specialDays = upcomingSpecialDays(cafe.specialDays, now.date, SPECIAL_DAYS_HORIZON);
  const todayIsSpecial = specialDays[0]?.date === now.date;
  const place = [
    cafe.neighborhood,
    cafe.city !== "Matamoros" ? cafe.city : null,
    priceLevelLabel(cafe.priceLevel),
  ].filter(Boolean);
  const address = [cafe.address, cafe.neighborhood, cafe.city].filter(Boolean).join(", ");

  const { page } = cafe.branding;

  /** Cada bloque de la página; el que no tiene nada que mostrar queda en `null`. */
  const blocks: Record<PageBlock, ReactNode> = {
    loyalty,
    happenings:
      happenings.length > 0 ? (
        <>
          <TicketRow title={`Hoy en ${cafe.name}`} items={today} now={now} />
          <TicketRow title="Próximamente" items={upcoming} now={now} />
        </>
      ) : null,
    about: cafe.description || chips.length > 0 ? (
      <Card>
        <SectionTitle>{best.length > 0 ? "Lo mejor de aquí" : "Cómo es"}</SectionTitle>
        <div className="flex flex-col gap-3">
          {best.length > 0 ? (
            <ul className="grid auto-cols-fr grid-flow-col gap-2">
              {best.map((c) => (
                <li key={c.key} className="flex min-w-0 flex-col gap-1.5 rounded-2xl bg-leaf p-3 text-sm font-extrabold leading-tight wrap-anywhere">
                  <span className="text-forest">{c.icon ? <NamedIcon icon={c.icon} size={26} /> : <StarIcon size={26} />}</span>
                  {c.text}
                </li>
              ))}
            </ul>
          ) : null}
          {cafe.description ? <p className="whitespace-pre-line">{cafe.description}</p> : null}
          {rest.length > 0 ? (
            <ul className="flex flex-wrap gap-2">
              {rest.map((c) => (
                <li key={c.key} className="inline-flex items-center gap-1.5 rounded-full bg-leaf px-3 py-1.5 text-sm font-bold">
                  <NamedIcon icon={c.icon} size={16} />
                  {c.text}
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      </Card>
    ) : null,
    hours: schedule.length > 0 || specialDays.length > 0 ? (
      <Card>
        <div className="flex items-baseline justify-between gap-3">
          <SectionTitle>Horario</SectionTitle>
          <span className="text-sm font-extrabold text-forest">Hoy es {DAY_NAME[now.weekday].toLowerCase()}</span>
        </div>
        {specialDays.length > 0 ? (
          <ul aria-label="Días especiales" className="-mx-2.5 mb-2 flex flex-col gap-0.5 rounded-2xl bg-cream py-1">
            {specialDays.map((day) => (
              <li
                key={day.date}
                className={`flex justify-between gap-3 rounded-xl px-2.5 py-1.5 ${day.date === now.date ? "bg-leaf font-extrabold" : ""}`}
              >
                <span>
                  {specialDayLabel(day.date, now.date)}
                  {day.note ? <span className="block text-sm font-semibold text-forest">{day.note}</span> : null}
                </span>
                <span className="text-right">{describeSpecialDay(day)}</span>
              </li>
            ))}
          </ul>
        ) : null}
        <ul className="-mx-2.5 flex flex-col gap-0.5">
          {schedule.map((row) => {
            const isToday = !todayIsSpecial && row.days.includes(now.weekday);
            return (
              <li key={row.label} className={`flex justify-between gap-3 rounded-xl px-2.5 py-1.5 ${isToday ? "bg-leaf font-extrabold" : ""}`}>
                <span>{row.label}</span>
                <span className="text-right">{row.hours}</span>
              </li>
            );
          })}
        </ul>
      </Card>
    ) : null,
    menu: groups.length > 0 ? (
      <Card>
        <SectionTitle>Menú</SectionTitle>
        <ProfileMenu groups={groups} />
      </Card>
    ) : null,
    story: page.storyText ? (
      <Card>
        <SectionTitle>{page.storyTitle || "Nuestra historia"}</SectionTitle>
        <p className="whitespace-pre-line leading-relaxed">{page.storyText}</p>
      </Card>
    ) : null,
    gallery: cafe.photos.length > 0 ? <Gallery photos={cafe.photos} name={cafe.name} /> : null,
    link:
      page.linkLabel && page.linkUrl ? (
        <a
          href={page.linkUrl}
          target="_blank"
          rel="noreferrer nofollow"
          className="flex min-h-14 items-center justify-center rounded-2xl bg-forest px-5 text-center text-lg font-extrabold text-paper shadow-soft"
        >
          {page.linkLabel}
        </a>
      ) : null,
  };

  return (
    <article data-cafe-color={cafe.branding.color} className="flex flex-col gap-5">
      {/* Fijo y de lado a lado: el fondo cubre también lo que queda fuera de la columna. */}
      {page.background === "color" ? <div aria-hidden className="fixed inset-0 -z-10 bg-leaf" /> : null}
      <ProfileHero cafe={cafe} back={back} edit={edit} notice={notice}>
        <p className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-sm">
          <span className={`rounded-full px-2.5 py-1 font-extrabold text-ink ${state === "open" ? "bg-leaf" : "bg-cream"}`}>
            {describeOpenState(cafe, now)}
          </span>
          {place.length > 0 ? <span>{place.join(" · ")}</span> : null}
        </p>
        {cafe.rating ? (
          <p className="flex items-center gap-1.5 text-sm">
            <StarIcon size={18} fill="currentColor" className="text-forest" />
            <span>
              <strong className="font-extrabold">{cafe.rating.average.toFixed(1)}</strong> de 5 · {cafe.rating.people} personas la calificaron
            </span>
          </p>
        ) : null}
        <DirectionsButton cafeId={cafe.id} to={{ lat: cafe.lat, lng: cafe.lng }} />
      </ProfileHero>

      <QuickActions cafe={cafe} />

      <OtherBranches cafe={cafe} branches={branches} now={now} />

      {page.blocks.map((key) => (
        <Fragment key={key}>{blocks[key]}</Fragment>
      ))}

      {journal}

      {suggest}

      {cafe.address ? <p className="px-4 text-center text-sm">{address}</p> : null}
    </article>
  );
}


/** Mosaico de fotos: la primera a lo ancho y las demás en pares. */
function Gallery({ photos, name }: { photos: DirectoryCafe["photos"]; name: string }) {
  return (
    <section>
      <SectionTitle>Galería</SectionTitle>
      <ul className="grid grid-cols-2 gap-2.5">
        {photos.slice(0, MAX_GALLERY).map((p, i) => (
          <li key={p.url} className={i === 0 ? "col-span-2" : ""}>
            <Photo
              src={p.url}
              alt={p.caption ?? `${name}, foto ${i + 1}`}
              sizes={i === 0 ? "(min-width: 1024px) 672px, 100vw" : "(min-width: 1024px) 336px, 50vw"}
              className={`w-full rounded-3xl object-cover ${i === 0 ? "h-56 lg:h-72" : "h-40 lg:h-52"}`}
            />
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Boletos en fila que se desliza; si solo hay uno, ocupa todo el ancho. */
function TicketRow({ title, items, now }: { title: string; items: ScheduledHappening[]; now: LocalMoment }) {
  if (items.length === 0) return null;
  const single = items.length === 1;
  return (
    <section>
      <SectionTitle>{title}</SectionTitle>
      <ul className={single ? "" : "-mx-5 flex snap-x scroll-px-5 items-start gap-2.5 overflow-x-auto px-5 pb-3 [scrollbar-width:none]"}>
        {items.map(({ happening }) => (
          <li key={happening.id} className={single ? "" : "w-72 shrink-0 snap-start"}>
            <HappeningTicket happening={happening} now={now} />
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Categorías con productos, en el orden del catálogo. */
function menuGroups(cafe: DirectoryCafe, categories: DirectoryCategory[]): MenuGroup[] {
  const order = new Map(categories.map((c, i) => [c.key, i]));
  const labels = new Map(categories.map((c) => [c.key, c.label]));
  const position = (key: string) => order.get(key) ?? categories.length;
  const sorted = [...cafe.menu].sort((a, b) => position(a.categoryKey) - position(b.categoryKey));
  return groupBy(sorted, (m) => m.categoryKey).map(([key, items]) => ({ key, label: labels.get(key) ?? key, items }));
}
