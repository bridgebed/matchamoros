import type { ReactNode } from "react";
import { CafeBadge, SealIcon } from "@/modules/cafe-style";
import { splitHighlights, type CafeSeal } from "@/modules/cafe-style/domain";
import { DAY_NAME, describeSpecialDay, scheduleRows, specialDayLabel, upcomingSpecialDays, type LocalMoment } from "@/modules/cafes/domain";
import { HappeningTicket } from "@/modules/happenings";
import { scheduleHappenings, type ScheduledHappening } from "@/modules/happenings/domain";
import { groupBy } from "@/shared/lib/collections";
import { BeanIcon, StarIcon } from "@/shared/ui/icons";
import { NamedIcon } from "@/shared/ui/named-icon";
import { Card } from "@/shared/ui/page-shell";
import { describeOpenState, openState, PRICE_LEVEL_LABELS } from "../domain/status";
import type { DirectoryAttribute, DirectoryCafe, DirectoryCategory } from "../domain/types";
import { DirectionsButton } from "./directions-button";
import { PhotoCover } from "./photo-cover";
import { ProfileMenu, type MenuGroup } from "./profile-menu";
import { QuickActions } from "./quick-actions";

/** Con cuántos días de anticipación se anuncian los horarios especiales. */
const SPECIAL_DAYS_HORIZON = 30;

/** Ficha pública de una cafetería. `notice` va arriba de todo, `loyalty` invita a su tarjeta de cliente frecuente y `journal` es la franja privada del diario. */
export function CafeProfile({
  cafe,
  now,
  attributes,
  categories,
  back,
  notice,
  loyalty,
  journal,
}: {
  cafe: DirectoryCafe;
  now: LocalMoment;
  attributes: DirectoryAttribute[];
  categories: DirectoryCategory[];
  back: ReactNode;
  notice?: ReactNode;
  loyalty?: ReactNode;
  journal?: ReactNode;
}) {
  const state = openState(cafe, now);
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
    cafe.priceLevel ? PRICE_LEVEL_LABELS[cafe.priceLevel] : null,
  ].filter(Boolean);
  const address = [cafe.address, cafe.neighborhood, cafe.city].filter(Boolean).join(", ");

  return (
    <article data-cafe-color={cafe.branding.color} className="flex flex-col gap-5">
      <div>
        <ProfileCover back={back}>
          {cafe.photos.length > 0 ? <PhotoCover photos={cafe.photos} name={cafe.name} /> : <EmptyCover seal={cafe.branding.seal} />}
        </ProfileCover>
        <header className="relative mx-0 -mt-10 flex flex-col gap-3 rounded-3xl bg-card p-5 shadow-soft lg:mx-6">
          {notice}
          <div className="flex items-center gap-4">
            <CafeBadge logoUrl={cafe.branding.logoUrl} seal={cafe.branding.seal} name={cafe.name} />
            <div className="min-w-0">
              <h1 className="font-serif text-3xl font-semibold leading-tight wrap-anywhere">{cafe.name}</h1>
              {cafe.branding.tagline ? <p className="mt-1 font-serif italic leading-snug text-forest">{cafe.branding.tagline}</p> : null}
            </div>
          </div>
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
        </header>
      </div>

      <QuickActions cafe={cafe} />

      {loyalty}

      <TicketRow title={`Hoy en ${cafe.name}`} items={today} now={now} />
      <TicketRow title="Próximamente" items={upcoming} now={now} />

      {cafe.description || chips.length > 0 ? (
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
      ) : null}

      {schedule.length > 0 || specialDays.length > 0 ? (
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
      ) : null}

      {cafe.menu.length > 0 ? (
        <Card>
          <SectionTitle>Menú</SectionTitle>
          <ProfileMenu groups={menuGroups(cafe, categories)} />
        </Card>
      ) : null}

      {journal}

      {cafe.address ? <p className="px-4 text-center text-sm">{address}</p> : null}
    </article>
  );
}

/** Marco de la portada: de borde a borde en el celular, con el botón de regresar flotando encima. */
export function ProfileCover({ back, children }: { back: ReactNode; children?: ReactNode }) {
  return (
    <div className="relative -mx-5 h-72 overflow-hidden rounded-b-[2rem] bg-forest lg:mx-0 lg:h-96 lg:rounded-[2rem]">
      {children}
      <div className="absolute left-4 top-[max(1rem,env(safe-area-inset-top))]">{back}</div>
    </div>
  );
}

const MOTIF: readonly { left: string; top: string; rotate: number; seal?: boolean }[] = [
  { left: "26%", top: "12%", rotate: -20 },
  { left: "58%", top: "8%", rotate: 25, seal: true },
  { left: "86%", top: "20%", rotate: -10 },
  { left: "8%", top: "48%", rotate: 30, seal: true },
  { left: "42%", top: "40%", rotate: -35 },
  { left: "72%", top: "48%", rotate: 15 },
  { left: "22%", top: "70%", rotate: 10 },
  { left: "56%", top: "72%", rotate: -15, seal: true },
  { left: "90%", top: "68%", rotate: 35 },
];

/** Sin fotos: granos y el sello de la cafetería sobre su color. */
function EmptyCover({ seal }: { seal: CafeSeal }) {
  return (
    <div aria-hidden className="size-full text-paper">
      {MOTIF.map(({ left, top, rotate, seal: isSeal }) => (
        <span key={`${left}${top}`} className="absolute opacity-25" style={{ left, top, transform: `rotate(${rotate}deg)` }}>
          {isSeal ? <SealIcon seal={seal} size={26} /> : <BeanIcon size={24} filled={false} />}
        </span>
      ))}
    </div>
  );
}

const SectionTitle = ({ children }: { children: ReactNode }) => <h2 className="mb-2.5 font-serif text-xl font-semibold">{children}</h2>;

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
