import type { Metadata } from "next";
import { Suspense } from "react";
import { QuickCafeForm } from "@/modules/cafes";
import { getCafeRepository } from "@/modules/cafes/server";
import { loadOrError } from "@/shared/lib/errors";
import { PageShell } from "@/shared/ui/page-shell";

export const metadata: Metadata = { title: "Nueva cafetería" };

export default function NewCafePage() {
  return (
    <PageShell title="¿Dónde la encontraste?" eyebrow="Nueva cafetería" back={{ href: "/diario/cafeterias", label: "Mis cafeterías" }}>
      <p className="-mt-3">Solo dos cosas: el pin y el nombre. Lo demás lo llenas cuando quieras.</p>
      <Suspense fallback={<div aria-hidden className="h-72 animate-pulse rounded-[1.75rem] bg-leaf" />}>
        <QuickCafeFormWithExisting />
      </Suspense>
    </PageShell>
  );
}

/** Las cafeterías que ya tienes, para avisar si la nueva está repetida. */
async function QuickCafeFormWithExisting() {
  const { data } = await loadOrError(async () => (await getCafeRepository()).listForAdmin());
  const existing = (data ?? []).flatMap((c) => (c.lat != null && c.lng != null ? [{ id: c.id, name: c.name, lat: c.lat, lng: c.lng }] : []));
  return <QuickCafeForm existing={existing} />;
}
