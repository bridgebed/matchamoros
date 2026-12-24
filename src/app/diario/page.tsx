import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { formatMonthKey, Passport, passportStamps, PendingVisits, VisitCard } from "@/modules/journal";
import { getVisitRepository } from "@/modules/journal/server";
import { AccessPending } from "@/modules/users";
import { getUserRepository, ManagedCafeLinks } from "@/modules/users/server";
import { getAccess } from "@/shared/lib/actions";
import { groupBy } from "@/shared/lib/collections";
import { APP_TIME_ZONE } from "@/shared/lib/config";
import { localMonthKey } from "@/shared/lib/datetime";
import { loadOrError } from "@/shared/lib/errors";
import { PlusIcon, SlidersIcon } from "@/shared/ui/icons";
import { LoadError } from "@/shared/ui/load-error";
import { Card, PageShell } from "@/shared/ui/page-shell";

export const metadata: Metadata = { title: "Mi diario" };

export default function JournalPage() {
  return (
    <PageShell title="Mi diario de café" eyebrow="Solo para ti">
      <PendingVisits />
      <Suspense fallback={<p className="text-forest">Abriendo tu diario...</p>}>
        <JournalHome />
      </Suspense>
    </PageShell>
  );
}

const shortcutClass = "flex min-h-12 items-center justify-center rounded-2xl bg-card font-bold text-forest shadow-soft";

/** Lo que se ve depende de la cuenta: administrador, usuario con acceso o solicitud en revisión. */
async function JournalHome() {
  const { data: access, error } = await loadOrError(getAccess);
  if (error !== null) return <LoadError message={error} />;
  if (!access) redirect("/login?next=/diario");
  if (access === "pending" || access === "blocked") {
    return (
      <>
        <AccessPending blocked={access === "blocked"} />
        <Link href="/diario/cuenta" className={shortcutClass}>
          Mi cuenta
        </Link>
      </>
    );
  }

  return (
    <>
      {access === "member" ? (
        <Suspense fallback={null}>
          <ManagedCafeLinks />
        </Suspense>
      ) : null}
      <div className="grid auto-cols-fr grid-flow-col gap-2">
        {access === "admin" ? (
          <Link href="/diario/cafeterias" className={shortcutClass}>
            Mis cafeterías
          </Link>
        ) : null}
        <Link href="/diario/cuenta" className={shortcutClass}>
          Mi cuenta
        </Link>
      </div>
      {access === "admin" ? (
        <Link href="/diario/admin" className="flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-forest font-bold text-paper shadow-soft">
          <SlidersIcon size={20} />
          Administración
          <Suspense fallback={null}>
            <RequestsBadge />
          </Suspense>
        </Link>
      ) : null}
      <Link
        href="/diario/visitas/nueva"
        className="fixed bottom-[max(6.5rem,calc(env(safe-area-inset-bottom)+5.5rem))] right-[max(1.25rem,calc(50vw-14rem+1.25rem))] z-20 flex h-14 items-center gap-2 rounded-full bg-clay px-5 font-extrabold text-clay-ink shadow-[0_8px_20px_rgb(127_62_44/0.3)]"
      >
        <PlusIcon size={20} />
        Nueva visita
      </Link>
      <Suspense fallback={<p className="text-forest">Cargando tus visitas...</p>}>
        <Logbook />
      </Suspense>
    </>
  );
}

/** Solicitudes de acceso sin revisar. Si falla el conteo, el diario sigue abriendo. */
async function RequestsBadge() {
  const { data: requests } = await loadOrError(async () => (await getUserRepository()).countRequests());
  if (!requests) return null;
  return (
    <span className="rounded-full bg-clay px-2.5 py-0.5 text-sm font-extrabold text-clay-ink">
      {requests === 1 ? "1 solicitud" : `${requests} solicitudes`}
    </span>
  );
}

async function Logbook() {
  const { data: visits, error } = await loadOrError(async () => (await getVisitRepository()).listRecent(200));
  if (error !== null) return <LoadError message={error} />;

  if (visits.length === 0) {
    return (
      <Card>
        <p className="font-serif text-xl">Tu diario está en blanco.</p>
        <p className="mt-1 text-forest">Registra tu próxima visita: qué pediste, cómo estuvo y con quién fuiste.</p>
      </Card>
    );
  }

  const months = groupBy(visits, (v) => localMonthKey(new Date(v.visitedAt), APP_TIME_ZONE));
  const stamps = passportStamps(visits);
  return (
    <div className="flex flex-col gap-5">
      <dl className="grid grid-cols-2 gap-2">
        <div className="flex flex-col-reverse rounded-3xl bg-forest p-4 text-paper">
          <dt className="text-sm font-bold">{visits.length === 1 ? "visita" : "visitas"}</dt>
          <dd className="font-serif text-3xl font-semibold leading-none">{visits.length}</dd>
        </div>
        <div className="flex flex-col-reverse rounded-3xl bg-card p-4 shadow-soft">
          <dt className="text-sm font-bold text-forest">{stamps.length === 1 ? "cafetería" : "cafeterías"}</dt>
          <dd className="font-serif text-3xl font-semibold leading-none">{stamps.length}</dd>
        </div>
      </dl>
      <Passport stamps={stamps} />
      {months.map(([month, monthVisits]) => (
        <section key={month} className="flex flex-col gap-2">
          <h2 className="font-serif text-xl font-semibold first-letter:uppercase">{formatMonthKey(month)}</h2>
          {monthVisits.map((v) => (
            <VisitCard key={v.id} visit={v} />
          ))}
        </section>
      ))}
    </div>
  );
}
