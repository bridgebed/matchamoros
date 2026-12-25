import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { PlanBoard } from "@/modules/plans";
import { getPlanRepository } from "@/modules/plans/server";
import { isAdmin } from "@/shared/lib/actions";
import { loadOrError } from "@/shared/lib/errors";
import { LoadError } from "@/shared/ui/load-error";
import { PageShell } from "@/shared/ui/page-shell";
import { ToastProvider } from "@/shared/ui/toast";
import { SkeletonList } from "@/shared/ui/skeleton";

export const metadata: Metadata = { title: "Niveles" };

export default function PlansPage() {
  return (
    <ToastProvider>
      <PageShell title="Niveles" back={{ href: "/diario/admin", label: "Administración" }}>
        <Suspense fallback={<SkeletonList label="Cargando niveles..." />}>
          <Plans />
        </Suspense>
      </PageShell>
    </ToastProvider>
  );
}

async function Plans() {
  const { data, error } = await loadOrError(async () => Promise.all([isAdmin(), (await getPlanRepository()).load()]));
  if (error !== null) return <LoadError message={error} />;
  const [admin, catalog] = data;
  if (!admin) redirect("/diario");
  if (!catalog) return <LoadError message="La base de datos no está al día. Aplica las migraciones pendientes de supabase/migrations." />;
  return <PlanBoard plans={catalog.plans} />;
}
