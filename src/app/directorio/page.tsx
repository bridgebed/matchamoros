import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { toLocalMoment } from "@/modules/cafes/domain";
import { Directory } from "@/modules/directory";
import { loadDirectory } from "@/modules/directory/server";
import { APP_TIME_ZONE } from "@/shared/lib/config";
import { loadOrError } from "@/shared/lib/errors";
import { PageShell } from "@/shared/ui/page-shell";

export const metadata: Metadata = {
  title: "Directorio",
  description: "Cafeterías de Matamoros cerca de ti: mapa, filtros y Voy a tener suerte.",
};

export default function DirectoryPage() {
  return (
    <PageShell title="Cafés cerca de ti">
      <Suspense fallback={<p className="text-coffee">Buscando cafeterías...</p>}>
        <DirectoryLoader />
      </Suspense>
    </PageShell>
  );
}

async function DirectoryLoader() {
  // Datos en caché compartida, pero la hora ("abierto ahora") es de cada visita.
  await connection();
  const { data, error } = await loadOrError(loadDirectory);
  if (error !== null) {
    return <p className="rounded-2xl bg-red-50 p-4 text-red-800">No se pudo cargar el directorio. {error}</p>;
  }
  return <Directory data={data} initialNow={toLocalMoment(new Date(), APP_TIME_ZONE)} />;
}
