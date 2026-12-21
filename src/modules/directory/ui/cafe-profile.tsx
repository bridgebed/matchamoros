import { AttributeIcon } from "@/modules/cafes";
import type { LocalMoment } from "@/modules/cafes/domain";
import { scheduleHappenings } from "@/modules/happenings/domain";
import { HappeningCard } from "@/modules/happenings";
import { groupBy } from "@/shared/lib/collections";
import { directionsLinks } from "../domain/geo";
import { OPEN_STATE_LABELS, PRICE_LEVEL_LABELS, openState, weeklySchedule } from "../domain/status";
import type { DirectoryAttribute, DirectoryCafe, DirectoryCategory } from "../domain/types";

const mxn = (n: number) =>
  new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN", maximumFractionDigits: 0 }).format(n);

/** Ficha pública de una cafetería. */
export function CafeProfile({
  cafe,
  now,
  attributes,
  categories,
}: {
  cafe: DirectoryCafe;
  now: LocalMoment;
  attributes: DirectoryAttribute[];
  categories: DirectoryCategory[];
}) {
  const state = openState(cafe, now);
  const happenings = scheduleHappenings(cafe.happenings, now);
  const links = directionsLinks(cafe);
  const amenities = attributes.filter((a) => a.type === "boolean" && cafe.attributes[a.key] === true);
  const otherAttributes = attributes.filter(
    (a) => a.type !== "boolean" && cafe.attributes[a.key] !== undefined && cafe.attributes[a.key] !== null,
  );
  const categoryLabel = new Map(categories.map((c) => [c.key, c.label]));
  const categoryOrder = new Map(categories.map((c, i) => [c.key, i]));
  const menuGroups = groupBy(
    [...cafe.menu].sort((a, b) => (categoryOrder.get(a.categoryKey) ?? 99) - (categoryOrder.get(b.categoryKey) ?? 99)),
    (m) => m.categoryKey,
  );

  return (
    <article className="flex flex-col gap-4">
      {cafe.photos.length > 0 ? (
        <div className="-mx-5 flex snap-x gap-2 overflow-x-auto px-5">
          {cafe.photos.map((p) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              key={p.url}
              src={p.url}
              alt={p.caption ?? cafe.name}
              className="h-56 w-[85%] shrink-0 snap-center rounded-3xl object-cover"
            />
          ))}
        </div>
      ) : null}

      <header>
        <h2 className="font-serif text-3xl leading-tight">{cafe.name}</h2>
        <p className="text-forest">
          {[cafe.neighborhood, cafe.city !== "Matamoros" ? cafe.city : null, cafe.priceLevel ? PRICE_LEVEL_LABELS[cafe.priceLevel] : null]
            .filter(Boolean)
            .join(" · ")}
        </p>
        <p className={`mt-1 font-semibold ${state === "open" ? "text-matcha" : "text-forest"}`}>{OPEN_STATE_LABELS[state]}</p>
      </header>

      <div className="grid grid-cols-2 gap-2">
        <a
          href={links.google}
          target="_blank"
          rel="noreferrer"
          className="flex min-h-12 items-center justify-center rounded-2xl bg-forest font-semibold text-paper"
        >
          Cómo llegar
        </a>
        <a
          href={links.waze}
          target="_blank"
          rel="noreferrer"
          className="flex min-h-12 items-center justify-center rounded-2xl border border-forest font-semibold text-forest"
        >
          Abrir en Waze
        </a>
      </div>

      {cafe.description ? <p className="whitespace-pre-line">{cafe.description}</p> : null}

      {happenings.length > 0 ? (
        <section>
          <h3 className="mb-2 font-serif text-xl">Eventos y promos</h3>
          <ul className="flex flex-col gap-2">
            {happenings.map((item) => (
              <li key={item.happening.id}>
                <HappeningCard item={item} now={now} />
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {amenities.length > 0 || otherAttributes.length > 0 ? (
        <section>
          <h3 className="mb-2 font-serif text-xl">Lo que ofrece</h3>
          <ul className="flex flex-wrap gap-2">
            {amenities.map((a) => (
              <li key={a.key} className="inline-flex items-center gap-1.5 rounded-full bg-cream px-3 py-1 text-sm font-semibold">
                <AttributeIcon attributeKey={a.key} size={16} />
                {a.label}
              </li>
            ))}
            {otherAttributes.map((a) => (
              <li key={a.key} className="inline-flex items-center gap-1.5 rounded-full bg-cream px-3 py-1 text-sm font-semibold">
                <AttributeIcon attributeKey={a.key} size={16} />
                {a.label}: {String(cafe.attributes[a.key])}
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {cafe.hours.length > 0 ? (
        <section>
          <h3 className="mb-2 font-serif text-xl">Horario</h3>
          <ul>
            {weeklySchedule(cafe.hours).map((d) => (
              <li
                key={d.weekday}
                className={`flex justify-between gap-3 py-0.5 ${d.weekday === now.weekday ? "font-bold" : ""}`}
              >
                <span>{d.label}</span>
                <span className="text-right">{d.shifts.length ? d.shifts.join(", ") : "Cerrado"}</span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {cafe.menu.length > 0 ? (
        <section>
          <h3 className="mb-2 font-serif text-xl">Menú</h3>
          {menuGroups.map(([key, items]) => (
            <div key={key} className="mb-3">
              <h4 className="font-semibold text-forest">{categoryLabel.get(key) ?? key}</h4>
              <ul>
                {items.map((m) => (
                  <li key={m.name} className="flex justify-between gap-3 border-b border-latte/50 py-1">
                    <span>{m.name}</span>
                    <span className="shrink-0 text-right text-sm">
                      {m.prices
                        .map((p) => (p.sizeLabel && p.sizeLabel !== "Único" ? `${p.sizeLabel} ${mxn(p.priceMxn)}` : mxn(p.priceMxn)))
                        .join(" · ")}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </section>
      ) : null}

      {cafe.address || cafe.phone || cafe.instagram || cafe.website ? (
        <section className="flex flex-col gap-1">
          <h3 className="mb-1 font-serif text-xl">Contacto</h3>
          {cafe.address ? <p>{cafe.address}</p> : null}
          {cafe.phone ? (
            <a href={`tel:${cafe.phone.replace(/[^\d+]/g, "")}`} className="text-forest underline">
              {cafe.phone}
            </a>
          ) : null}
          {cafe.instagram ? (
            <a href={`https://instagram.com/${cafe.instagram}`} target="_blank" rel="noreferrer" className="text-forest underline">
              @{cafe.instagram}
            </a>
          ) : null}
          {cafe.website ? (
            <a href={cafe.website} target="_blank" rel="noreferrer" className="break-all text-forest underline">
              {cafe.website.replace(/^https?:\/\/(www\.)?/, "")}
            </a>
          ) : null}
        </section>
      ) : null}
    </article>
  );
}
