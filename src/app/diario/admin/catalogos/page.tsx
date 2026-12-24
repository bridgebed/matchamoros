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

export const metadata: Metadata = { title: "Catálogos" };

export default function CatalogsPage() {
  return (
    <ToastProvider>
      <PageShell title="Catálogos" back={{ href: "/diario/admin", label: "Administración" }}>
        <Suspense fallback={<div aria-hidden className="h-80 animate-pulse rounded-3xl bg-leaf motion-reduce:animate-none" />}>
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
