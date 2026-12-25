import type { Metadata } from "next";
import { Suspense } from "react";
import { Directory } from "@/modules/directory";
import { loadDirectory, serverNow } from "@/modules/directory/server";
import { loadOrError } from "@/shared/lib/errors";
import { Greeting } from "@/shared/ui/greeting";
import { PageShell } from "@/shared/ui/page-shell";
import { SkeletonList } from "@/shared/ui/skeleton";

export const metadata: Metadata = {
  title: "Directorio",
  description: "Cafeterías de Matamoros cerca de ti: mapa, filtros y Voy a tener suerte.",
};

export default function DirectoryPage() {
  return (
    <PageShell title="¿Un cafecito cerca?" eyebrow={<Greeting />} wide>
      <Suspense fallback={<SkeletonList label="Buscando cafeterías..." itemClassName="h-52" />}>
        <DirectoryLoader />
      </Suspense>
    </PageShell>
  );
}

async function DirectoryLoader() {
  // Todo viene de la caché compartida, así la pestaña se descarga de antemano y abre sin esperar.
  // La hora va aparte, sin `await`, porque es de cada visita (ver `useNow`).
  const { data, error } = await loadOrError(loadDirectory);
  if (error !== null) {
    return <p className="rounded-3xl bg-red-50 p-4 text-red-800">No se pudo cargar el directorio. {error}</p>;
  }
  return <Directory data={data} serverNow={serverNow()} />;
}
