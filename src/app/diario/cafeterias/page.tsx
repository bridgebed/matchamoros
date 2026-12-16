import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { CAFE_STATUS_LABELS } from "@/modules/cafes";
import { getCafeRepository } from "@/modules/cafes/server";
import { loadOrError } from "@/shared/lib/errors";
import { LoadError } from "@/shared/ui/load-error";
import { Card, PageShell } from "@/shared/ui/page-shell";

export const metadata: Metadata = { title: "Mis cafeterías" };

export default function CafesPage() {
  return (
    <PageShell title="Mis cafeterías">
      <Link
        href="/diario/cafeterias/nueva"
        className="flex min-h-12 items-center justify-center rounded-xl bg-coffee font-semibold text-paper"
      >
        + Registrar cafetería
      </Link>
      <Link
        href="/diario/cafeterias/importar"
        className="flex min-h-12 items-center justify-center rounded-xl border border-coffee font-semibold text-coffee"
      >
        Importar desde JSON
      </Link>
      <Suspense fallback={<p className="text-coffee">Cargando cafeterías...</p>}>
        <CafeList />
      </Suspense>
    </PageShell>
  );
}

async function CafeList() {
  const { data: cafes, error } = await loadOrError(async () => (await getCafeRepository()).listForAdmin());
  if (error !== null) return <LoadError message={error} />;
  if (cafes.length === 0) {
    return (
      <Card>
        <p className="text-coffee">Aún no registras cafeterías. Empieza por tu favorita.</p>
      </Card>
    );
  }
  return (
    <ul className="flex flex-col gap-2">
      {cafes.map((cafe) => (
        <li key={cafe.id}>
          <Link
            href={`/diario/cafeterias/${cafe.id}`}
            className="flex items-center justify-between gap-3 rounded-2xl border border-latte bg-white/70 p-4"
          >
            <span>
              <span className="block font-serif text-lg">{cafe.name}</span>
              <span className="text-sm text-coffee">
                {[cafe.neighborhood, cafe.status !== "active" ? CAFE_STATUS_LABELS[cafe.status] : null].filter(Boolean).join(" · ") ||
                  "Sin colonia"}
              </span>
            </span>
            <span
              className={`rounded-full px-3 py-1 text-xs font-semibold ${cafe.isPublished ? "bg-matcha/20 text-matcha" : "bg-latte/50 text-coffee"}`}
            >
              {cafe.isPublished ? "Pública" : "Oculta"}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
