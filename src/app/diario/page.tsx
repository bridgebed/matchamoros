import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { formatMonthKey, PendingVisits, VisitCard } from "@/modules/journal";
import { getVisitRepository } from "@/modules/journal/server";
import { groupBy } from "@/shared/lib/collections";
import { APP_TIME_ZONE } from "@/shared/lib/config";
import { localMonthKey } from "@/shared/lib/datetime";
import { loadOrError } from "@/shared/lib/errors";
import { createClient } from "@/shared/lib/supabase/server";
import { LoadError } from "@/shared/ui/load-error";
import { Card, PageShell } from "@/shared/ui/page-shell";

export const metadata: Metadata = { title: "Mi diario" };

export default function JournalPage() {
  return (
    <PageShell title="Mi diario de café">
      <Link
        href="/diario/visitas/nueva"
        className="flex min-h-12 items-center justify-center rounded-xl bg-coffee font-semibold text-paper"
      >
        + Registrar visita
      </Link>
      <div className="grid grid-cols-2 gap-2">
        <Link
          href="/diario/cafeterias"
          className="flex min-h-12 items-center justify-center rounded-xl border border-coffee font-semibold text-coffee"
        >
          Mis cafeterías
        </Link>
        <Link
          href="/diario/cuenta"
          className="flex min-h-12 items-center justify-center rounded-xl border border-coffee font-semibold text-coffee"
        >
          Mi cuenta
        </Link>
      </div>
      <PendingVisits />
      <Suspense fallback={<p className="text-coffee">Abriendo tu diario...</p>}>
        <Logbook />
      </Suspense>
    </PageShell>
  );
}

async function Logbook() {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  if (!auth?.claims) redirect("/login?next=/diario");

  const { data: visits, error } = await loadOrError(async () => (await getVisitRepository()).listRecent(200));
  if (error !== null) return <LoadError message={error} />;

  if (visits.length === 0) {
    return (
      <Card>
        <p className="font-serif text-xl">Tu diario está en blanco.</p>
        <p className="mt-1 text-coffee">Registra tu próxima visita: qué pediste, cómo estuvo y con quién fuiste.</p>
      </Card>
    );
  }

  const months = groupBy(visits, (v) => localMonthKey(new Date(v.visitedAt), APP_TIME_ZONE));
  return (
    <div className="flex flex-col gap-5">
      {months.map(([month, monthVisits]) => (
        <section key={month} className="flex flex-col gap-2">
          <h2 className="font-serif text-xl first-letter:uppercase text-coffee">{formatMonthKey(month)}</h2>
          {monthVisits.map((v) => (
            <VisitCard key={v.id} visit={v} />
          ))}
        </section>
      ))}
    </div>
  );
}
