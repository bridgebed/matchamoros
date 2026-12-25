import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { CatalogDesk } from "@/modules/catalogs";
import { getCatalogRepository } from "@/modules/catalogs/server";
import { isAdmin } from "@/shared/lib/actions";
import { loadOrError } from "@/shared/lib/errors";
import { LoadError } from "@/shared/ui/load-error";
import { PageShell } from "@/shared/ui/page-shell";
import { ToastProvider } from "@/shared/ui/toast";
import { Skeleton } from "@/shared/ui/skeleton";

export const metadata: Metadata = { title: "Catálogos" };

export default function CatalogsPage() {
  return (
    <ToastProvider>
      <PageShell title="Catálogos" back={{ href: "/diario/admin", label: "Administración" }}>
        <Suspense fallback={<Skeleton className="h-80" />}>
          <Desk />
        </Suspense>
      </PageShell>
    </ToastProvider>
  );
}

async function Desk() {
  const { data, error } = await loadOrError(async () => {
    const repository = await getCatalogRepository();
    return Promise.all([isAdmin(), repository.load()]);
  });
  if (error !== null) return <LoadError message={error} />;
  const [admin, catalogs] = data;
  if (!admin) redirect("/diario");
  return <CatalogDesk {...catalogs} />;
}
