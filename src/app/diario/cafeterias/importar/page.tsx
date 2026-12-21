import type { Metadata } from "next";
import { Suspense } from "react";
import { CafeImporter } from "@/modules/cafes";
import { getCafeRepository } from "@/modules/cafes/server";
import { loadOrError } from "@/shared/lib/errors";
import { LoadError } from "@/shared/ui/load-error";
import { Card, PageShell } from "@/shared/ui/page-shell";

export const metadata: Metadata = { title: "Importar cafeterías" };

export default function ImportCafesPage() {
  return (
    <PageShell title="Importar cafeterías" back={{ href: "/diario/cafeterias", label: "Mis cafeterías" }}>
      <p className="text-forest">
        Pega la lista en JSON. Antes de guardar verás cuáles se crean y cuáles se saltan (por ejemplo, las que ya tienes).
      </p>
      <Card>
        <Suspense fallback={<p className="text-forest">Cargando tu catálogo...</p>}>
          <Importer />
        </Suspense>
      </Card>
    </PageShell>
  );
}

async function Importer() {
  const { data, error } = await loadOrError(async () => (await getCafeRepository()).listForAdmin());
  if (error !== null) return <LoadError message={error} />;
  return <CafeImporter existingSlugs={data.map((c) => c.slug)} />;
}
