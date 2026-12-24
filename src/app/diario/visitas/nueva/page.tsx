import type { Metadata } from "next";
import Link from "next/link";
import { io } from "next/cache";
import { Suspense } from "react";
import { z } from "zod";
import { getCafeRepository } from "@/modules/cafes/server";
import { VisitForm } from "@/modules/journal";
import { getVisitRepository } from "@/modules/journal/server";
import { getMenuRepository } from "@/modules/menu/server";
import { APP_TIME_ZONE } from "@/shared/lib/config";
import { toLocalInputValue } from "@/shared/lib/datetime";
import { loadOrError } from "@/shared/lib/errors";
import { LoadError } from "@/shared/ui/load-error";
import { Card, PageShell } from "@/shared/ui/page-shell";

export const metadata: Metadata = { title: "Nueva visita" };

export default function NewVisitPage({ searchParams }: PageProps<"/diario/visitas/nueva">) {
  return (
    <PageShell title="Nueva visita" back={{ href: "/diario", label: "Mi diario" }}>
      <Suspense fallback={<p className="text-forest">Preparando la página...</p>}>
        <NewVisit searchParams={searchParams} />
      </Suspense>
    </PageShell>
  );
}

async function NewVisit({ searchParams }: Pick<PageProps<"/diario/visitas/nueva">, "searchParams">) {
  const { cafe } = await searchParams;
  const cafeId = typeof cafe === "string" && z.uuid().safeParse(cafe).success ? cafe : undefined;

  const result = await loadOrError(async () => {
    const [cafes, visits, menu] = await Promise.all([getCafeRepository(), getVisitRepository(), getMenuRepository()]);
    return Promise.all([
      cafes.listForAdmin(),
      visits.listRatingDimensions(),
      visits.listMoods(),
      cafeId ? menu.listByCafe(cafeId) : Promise.resolve([]),
    ]);
  });
  if (result.error !== null) return <LoadError message={result.error} />;
  const [cafes, dimensions, moods, menuItems] = result.data;

  if (cafes.length === 0) {
    return (
      <Card>
        <p>Primero registra la cafetería que visitaste.</p>
        <Link href="/diario/cafeterias/nueva" className="mt-2 inline-block font-semibold text-forest underline">
          Registrar cafetería
        </Link>
      </Card>
    );
  }

  await io();
  const newVisit = { id: crypto.randomUUID(), visitedAt: toLocalInputValue(new Date(), APP_TIME_ZONE), cafeId };

  return (
    <Card>
      <VisitForm
        cafes={cafes.filter((c) => c.status !== "closed" || c.id === cafeId).map((c) => ({ id: c.id, name: c.name }))}
        dimensions={dimensions}
        moods={moods}
        newVisit={newVisit}
        initialMenu={menuItems.map((i) => ({ id: i.id, name: i.name }))}
      />
    </Card>
  );
}
