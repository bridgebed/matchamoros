import type { Metadata } from "next";
import { Suspense } from "react";
import { Discover } from "@/modules/directory";
import { loadDirectory, serverNow } from "@/modules/directory/server";
import { loadOrError } from "@/shared/lib/errors";
import { ContactCard } from "@/shared/ui/contact-card";
import { Greeting } from "@/shared/ui/greeting";
import { PageShell } from "@/shared/ui/page-shell";
import { Skeleton } from "@/shared/ui/skeleton";

export const metadata: Metadata = {
  title: "Descubrir",
  description: "Cafeterías de Matamoros para antojarse: abiertas cerca de ti, eventos de la semana y Voy a tener suerte.",
};

export default function DiscoverPage() {
  return (
    <PageShell title="¿Qué se antoja hoy?" eyebrow={<Greeting />} wide>
      <Suspense fallback={<DiscoverSkeleton />}>
        <DiscoverLoader />
      </Suspense>
      <div className="mt-3">
        <ContactCard />
      </div>
    </PageShell>
  );
}

/** Misma forma que la portada: buscador, dado y tarjetas. */
function DiscoverSkeleton() {
  return (
    <div className="flex flex-col gap-7">
      <p role="status" className="sr-only">
        Preparando el café...
      </p>
      <Skeleton className="h-13 lg:max-w-xl" />
      <Skeleton className="h-60" />
      <div className="grid grid-cols-2 gap-2.5">
        {[1, 2, 3, 4].map((n) => (
          <Skeleton key={n} className="h-24" />
        ))}
      </div>
    </div>
  );
}

async function DiscoverLoader() {
  // Todo viene de la caché compartida, así la pestaña se descarga de antemano y abre sin esperar.
  // La hora va aparte, sin `await`, porque es de cada visita (ver `useNow`).
  const { data, error } = await loadOrError(loadDirectory);
  if (error !== null) {
    return <p className="rounded-3xl bg-red-50 p-4 text-red-800">No se pudieron cargar las cafeterías. {error}</p>;
  }
  return <Discover data={data} serverNow={serverNow()} />;
}
