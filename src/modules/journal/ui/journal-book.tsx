"use client";

import { useState } from "react";
import { BadgeList, type BadgeView } from "@/modules/badges";
import { localDay, topCafe, weekStreak } from "@/modules/badges/domain";
import { formatMxn } from "@/shared/lib/money";
import { APP_TIME_ZONE } from "@/shared/lib/config";
import { AppLink } from "@/shared/ui/app-link";
import { Card } from "@/shared/ui/page-shell";
import { Segmented } from "@/shared/ui/segmented";
import type { Visit } from "../data/visit-repository";
import { favoriteTasting, passportStamps } from "../domain/summary";
import { Passport, type PassportCafe } from "./passport";
import { VisitCalendar } from "./visit-calendar";
import { VisitCard } from "./visit-card";

const TABS = [
  { value: "visitas", label: "Mis visitas" },
  { value: "pasaporte", label: "Pasaporte" },
] as const;
type Tab = (typeof TABS)[number]["value"];

/** El diario: invitación a registrar, visitas por mes y pasaporte con insignias. */
export function JournalBook({
  visits,
  covers,
  cafes,
  badges,
  today,
  initialTab,
}: {
  /** De la más reciente a la más antigua. */
  visits: Visit[];
  /** Primera foto de cada visita, por id. */
  covers: Record<string, string>;
  cafes: PassportCafe[];
  /** `null` si aún no se pueden cargar. */
  badges: BadgeView[] | null;
  /** Fecha local "AAAA-MM-DD". */
  today: string;
  initialTab?: string;
}) {
  const [tab, setTab] = useState<Tab>(initialTab === "pasaporte" ? "pasaporte" : "visitas");
  const days = visits.map((v) => localDay(v.visitedAt, APP_TIME_ZONE));
  const recent = passportStamps(visits).slice(0, 3);
  const streak = weekStreak(days, today).current;

  const choose = (next: Tab) => {
    setTab(next);
    // En la dirección, para volver a la misma pestaña al regresar de una visita.
    window.history.replaceState(null, "", window.location.pathname + (next === "pasaporte" ? "?ver=pasaporte" : ""));
  };

  return (
    <>
      <section className="flex flex-col gap-3 rounded-3xl bg-forest p-5 text-paper shadow-soft">
        <div>
          <h2 className="font-serif text-2xl font-semibold leading-tight">¿Dónde es el café hoy?</h2>
          {streak > 1 ? <p className="mt-1 text-sm font-bold">🔥 Llevas {streak} semanas seguidas con café</p> : null}
        </div>
        <AppLink
          href="/diario/visitas/nueva"
          className="flex min-h-13 items-center justify-center rounded-2xl bg-clay px-4 text-lg font-extrabold text-clay-ink shadow-[0_5px_0_#b8694d] active:translate-y-0.5 active:shadow-[0_3px_0_#b8694d]"
        >
          Registrar visita
        </AppLink>
        {recent.length > 0 ? (
          <div className="mt-1 flex flex-wrap items-center gap-2">
            <span className="text-sm font-bold">Otra vez en</span>
            {recent.map((c) => (
              <AppLink
                key={c.cafeId}
                href={`/diario/visitas/nueva?cafe=${c.cafeId}`}
                className="flex min-h-11 items-center rounded-full border border-paper/60 px-4 text-sm font-extrabold"
              >
                {c.cafeName}
              </AppLink>
            ))}
          </div>
        ) : null}
      </section>
      <Segmented label="Tu diario" options={TABS} value={tab} onChange={(t) => choose(t || "visitas")} />
      {tab === "visitas" ? (
        <VisitsTab visits={visits} days={days} covers={covers} today={today} />
      ) : (
        <PassportTab visits={visits} days={days} cafes={cafes} badges={badges} today={today} />
      )}
    </>
  );
}

function VisitsTab({ visits, days, covers, today }: { visits: Visit[]; days: string[]; covers: Record<string, string>; today: string }) {
  // Abre en el mes de la última visita, para no recibirte con una página vacía.
  const [month, setMonth] = useState((days[0] ?? today).slice(0, 7));
  const [day, setDay] = useState<string | null>(null);
  if (visits.length === 0) {
    return (
      <Card>
        <p className="font-serif text-xl font-semibold">Tu diario está en blanco</p>
        <p className="mt-1 text-forest">Registra tu primera visita y gana tu primer sello y tu primera insignia.</p>
      </Card>
    );
  }
  const counts = new Map<string, number>();
  for (const d of days) counts.set(d, (counts.get(d) ?? 0) + 1);
  const shown = visits.filter((_, i) => (day ? days[i] === day : days[i].startsWith(month)));
  const spent = shown.reduce((sum, v) => sum + (v.spentMxn ?? 0), 0);

  return (
    <>
      <VisitCalendar
        month={month}
        first={days[days.length - 1].slice(0, 7)}
        today={today}
        counts={counts}
        selected={day}
        onMonth={(m) => {
          setMonth(m);
          setDay(null);
        }}
        onSelect={setDay}
      />
      <div className="flex min-h-11 items-center justify-between gap-3">
        <p role="status" className="text-sm text-forest">
          {shown.length === 0 ? "Sin visitas este mes" : `${shown.length} ${shown.length === 1 ? "visita" : "visitas"}${spent > 0 ? ` · ${formatMxn(spent)}` : ""}`}
        </p>
        {day ? (
          <button type="button" onClick={() => setDay(null)} className="min-h-11 font-extrabold text-forest underline">
            Ver todo el mes
          </button>
        ) : null}
      </div>
      <ul className="flex flex-col gap-2">
        {shown.map((v) => (
          <li key={v.id}>
            <VisitCard visit={v} photoUrl={covers[v.id]} />
          </li>
        ))}
      </ul>
    </>
  );
}

function PassportTab({
  visits,
  days,
  cafes,
  badges,
  today,
}: {
  visits: Visit[];
  days: string[];
  cafes: PassportCafe[];
  badges: BadgeView[] | null;
  today: string;
}) {
  const visited = new Set(visits.map((v) => v.cafeId));
  const unknown = cafes.filter((c) => !visited.has(c.id));
  // Cambia cada día, pero no con cada visita a la pantalla.
  const suggestion = unknown.length ? unknown[Number(today.replaceAll("-", "")) % unknown.length] : null;
  const favorite = favoriteTasting(visits);
  const top = topCafe(visits);
  const best = weekStreak(days, today).best;
  const facts = [
    favorite ? { label: "Lo mejor que has probado", value: favorite } : null,
    top && top.visits > 1 ? { label: `Tu lugar (${top.visits} visitas)`, value: top.cafeName } : null,
    best > 1 ? { label: "Tu mejor racha", value: `${best} semanas` } : null,
  ].filter((f) => f !== null);

  return (
    <>
      <Passport visits={visits} cafes={cafes} suggestion={suggestion} />
      {facts.length > 0 ? (
        <dl className="flex flex-col divide-y divide-cream rounded-3xl bg-card px-5 shadow-soft">
          {facts.map((f) => (
            <div key={f.label} className="py-3">
              <dt className="text-sm text-forest">{f.label}</dt>
              <dd className="font-serif text-lg font-semibold leading-tight">{f.value}</dd>
            </div>
          ))}
        </dl>
      ) : null}
      {badges ? <BadgeList badges={badges} /> : null}
    </>
  );
}
