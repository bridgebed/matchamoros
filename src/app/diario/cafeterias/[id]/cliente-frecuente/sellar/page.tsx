import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { z } from "zod";
import { toLocalMoment } from "@/modules/cafes/domain";
import { StampCounter } from "@/modules/loyalty";
import { getLoyaltyRepository } from "@/modules/loyalty/server";
import { APP_TIME_ZONE } from "@/shared/lib/config";
import { loadOrError } from "@/shared/lib/errors";
import { LoadError } from "@/shared/ui/load-error";
import { PageShell } from "@/shared/ui/page-shell";

export const metadata: Metadata = { title: "Dar un sello" };

export default function StampPage({ params }: PageProps<"/diario/cafeterias/[id]/cliente-frecuente/sellar">) {
  return (
    <Suspense fallback={<PageShell title="Dar un sello">{null}</PageShell>}>
      <Counter params={params} />
    </Suspense>
  );
}

async function Counter({ params }: Pick<PageProps<"/diario/cafeterias/[id]/cliente-frecuente/sellar">, "params">) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const { data: desk, error } = await loadOrError(async () => (await getLoyaltyRepository()).desk(id));
  const home = `/diario/cafeterias/${id}/cliente-frecuente`;
  if (error === null && !desk?.program) redirect(home);
  return (
    <PageShell title="Dar un sello" eyebrow={desk?.cafe.name} back={{ href: home, label: "Cliente frecuente" }}>
      {error !== null ? <LoadError message={error} /> : <StampCounter cafeId={id} today={toLocalMoment(new Date(), APP_TIME_ZONE).date} />}
    </PageShell>
  );
}
