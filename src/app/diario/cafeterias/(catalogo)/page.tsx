import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { CafeList } from "@/modules/admin";
import { toListItem } from "@/modules/admin/domain";
import { loadAdminCatalog } from "@/modules/admin/server";
import { isAdmin } from "@/shared/lib/actions";
import { loadOrError } from "@/shared/lib/errors";
import { AppLink } from "@/shared/ui/app-link";
import { LoadError } from "@/shared/ui/load-error";
import { Card, PageShell } from "@/shared/ui/page-shell";
import { SkeletonList } from "@/shared/ui/skeleton";

export const metadata: Metadata = { title: "Mis cafeterías" };

export default function CafesPage({ searchParams }: PageProps<"/diario/cafeterias">) {
  return (
    <PageShell title="Mis cafeterías" back={{ href: "/diario", label: "Mi diario" }}>
      <div className="grid grid-cols-2 gap-2">
        <AppLink href="/diario/cafeterias/nueva" className="flex min-h-12 items-center justify-center rounded-2xl bg-forest font-bold text-paper">
          + Registrar
        </AppLink>
        <AppLink
          href="/diario/cafeterias/importar"
          className="flex min-h-12 items-center justify-center rounded-2xl border border-forest font-bold text-forest"
        >
          Importar
        </AppLink>
      </div>
      <Suspense fallback={<SkeletonList label="Cargando cafeterías..." />}>
        <Cafes searchParams={searchParams} />
      </Suspense>
    </PageShell>
  );
}

/** `?falta=horario` o `?ver=pendientes` abren la lista ya filtrada. */
async function Cafes({ searchParams }: Pick<PageProps<"/diario/cafeterias">, "searchParams">) {
  const { falta, ver } = await searchParams;
  const { data, error } = await loadOrError(() => Promise.all([isAdmin(), loadAdminCatalog()]));
  if (error !== null) return <LoadError message={error} />;
  const [admin, catalog] = data;
  if (!admin) redirect("/diario");
  if (catalog.length === 0) return <Card>Aún no registras cafeterías. Empieza por tu favorita.</Card>;
  return (
    <CafeList
      // La lista puede seguir montada al volver del panel con otro filtro.
      key={`${falta}|${ver}`}
      cafes={catalog.map(toListItem)}
      initialGap={typeof falta === "string" ? falta : undefined}
      initialView={typeof ver === "string" ? ver : undefined}
    />
  );
}
