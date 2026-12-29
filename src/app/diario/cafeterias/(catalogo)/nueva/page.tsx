import type { Metadata } from "next";
import { Suspense } from "react";
import { QuickCafeForm } from "@/modules/cafes";
import { getCafeRepository } from "@/modules/cafes/server";
import { loadOrError } from "@/shared/lib/errors";
import { BackLink } from "@/shared/ui/back-link";
import { PageShell } from "@/shared/ui/page-shell";
import { Skeleton } from "@/shared/ui/skeleton";

export const metadata: Metadata = { title: "Nueva cafetería" };

/** `?nombre=&zona=&instagram=` llegan desde una cafetería sugerida, y se regresa a las sugerencias. */
export default function NewCafePage({ searchParams }: PageProps<"/diario/cafeterias/nueva">) {
  return (
    <PageShell
      title="¿Dónde la encontraste?"
      eyebrow="Nueva cafetería"
      back={
        <Suspense fallback={<BackLink {...TO_CAFES} />}>
          <BackFromNew searchParams={searchParams} />
        </Suspense>
      }
    >
      <p className="-mt-3">Solo dos cosas: el pin y el nombre. Lo demás lo llenas cuando quieras.</p>
      <Suspense fallback={<Skeleton className="h-72" />}>
        <QuickCafeFormWithExisting searchParams={searchParams} />
      </Suspense>
    </PageShell>
  );
}

const TO_CAFES = { href: "/diario/cafeterias", label: "Mis cafeterías" };
type Search = Pick<PageProps<"/diario/cafeterias/nueva">, "searchParams">;

/** Lo que mandó quien la sugirió, o `null` si es un alta normal. */
async function readSuggested(searchParams: Search["searchParams"]) {
  const params = await searchParams;
  const text = (key: string) => (typeof params[key] === "string" ? params[key] : "");
  return params.nombre ? { name: text("nombre"), area: text("zona"), instagram: text("instagram") } : null;
}

async function BackFromNew({ searchParams }: Search) {
  const suggested = await readSuggested(searchParams);
  return <BackLink {...(suggested ? { href: "/diario/admin/sugerencias", label: "Sugerencias" } : TO_CAFES)} />;
}

/** Las cafeterías que ya tienes, para avisar si la nueva está repetida. */
async function QuickCafeFormWithExisting({ searchParams }: Search) {
  const suggested = await readSuggested(searchParams);
  const { data } = await loadOrError(async () => (await getCafeRepository()).listForAdmin());
  const existing = (data ?? []).flatMap((c) => (c.lat != null && c.lng != null ? [{ id: c.id, name: c.name, lat: c.lat, lng: c.lng }] : []));
  return (
    <>
      {suggested?.area ? (
        <p className="rounded-2xl bg-leaf px-4 py-3">
          Quien la sugirió dice que está en: <strong className="font-extrabold wrap-anywhere">{suggested.area}</strong>
        </p>
      ) : null}
      <QuickCafeForm existing={existing} suggested={suggested ?? undefined} />
    </>
  );
}
