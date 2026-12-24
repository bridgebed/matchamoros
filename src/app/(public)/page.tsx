import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { toLocalMoment } from "@/modules/cafes/domain";
import { Discover } from "@/modules/directory";
import { loadDirectory } from "@/modules/directory/server";
import { APP_TIME_ZONE } from "@/shared/lib/config";
import { loadOrError } from "@/shared/lib/errors";
import { ContactCard } from "@/shared/ui/contact-card";
import { Greeting } from "@/shared/ui/greeting";
import { PageShell } from "@/shared/ui/page-shell";

export const metadata: Metadata = {
  title: "Descubrir",
  description: "Cafeterías de Matamoros para antojarse: abiertas cerca de ti, eventos de la semana y Voy a tener suerte.",
};

export default function DiscoverPage() {
  return (
    <PageShell title="¿Qué se antoja hoy?" eyebrow={<Greeting />} wide>
      <Suspense fallback={<p className="text-forest">Preparando el café...</p>}>
        <DiscoverLoader />
      </Suspense>
      <div className="mt-3">
        <ContactCard />
      </div>
    </PageShell>
  );
}

async function DiscoverLoader() {
  // Datos en caché compartida; la hora ("abierto ahora") es de cada visita.
  await connection();
  const { data, error } = await loadOrError(loadDirectory);
  if (error !== null) {
    return <p className="rounded-3xl bg-red-50 p-4 text-red-800">No se pudieron cargar las cafeterías. {error}</p>;
  }
  return <Discover data={data} initialNow={toLocalMoment(new Date(), APP_TIME_ZONE)} />;
}
