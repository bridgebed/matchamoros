import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { PendingList } from "@/modules/admin";
import { pendingCafes } from "@/modules/admin/domain";
import { loadAdminCatalog } from "@/modules/admin/server";
import { isAdmin } from "@/shared/lib/actions";
import { loadOrError } from "@/shared/lib/errors";
import { LoadError } from "@/shared/ui/load-error";
import { Card, PageShell } from "@/shared/ui/page-shell";

export const metadata: Metadata = { title: "Por completar" };

export default function PendingPage({ searchParams }: PageProps<"/diario/admin/pendientes">) {
  return (
    <PageShell title="Por completar" back={{ href: "/diario/admin", label: "Administración" }}>
      <Suspense fallback={<p className="text-forest">Revisando tus cafeterías...</p>}>
        <Pending searchParams={searchParams} />
      </Suspense>
    </PageShell>
  );
}

/** `?falta=horario` abre la lista ya filtrada. */
async function Pending({ searchParams }: Pick<PageProps<"/diario/admin/pendientes">, "searchParams">) {
  const { falta } = await searchParams;
  const { data, error } = await loadOrError(() => Promise.all([isAdmin(), loadAdminCatalog()]));
  if (error !== null) return <LoadError message={error} />;
  const [admin, catalog] = data;
  if (!admin) redirect("/diario");

  const cafes = pendingCafes(catalog);
  if (cafes.length === 0) return <Card>Todas tus cafeterías públicas están completas.</Card>;
  return <PendingList cafes={cafes} initialKey={typeof falta === "string" ? falta : undefined} />;
}
