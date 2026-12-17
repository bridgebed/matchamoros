import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import { z } from "zod";
import { AttributePicker, CafeForm, HoursEditor } from "@/modules/cafes";
import { toLocalMoment } from "@/modules/cafes/domain";
import { getCafeRepository } from "@/modules/cafes/server";
import { CafeJournal } from "@/modules/journal";
import { HappeningEditor } from "@/modules/happenings";
import { getHappeningRepository } from "@/modules/happenings/server";
import { getVisitRepository } from "@/modules/journal/server";
import { MenuEditor, MenuImporter } from "@/modules/menu";
import { getMenuRepository } from "@/modules/menu/server";
import { PhotoManager } from "@/modules/photos";
import { getPhotoRepository } from "@/modules/photos/server";
import { APP_TIME_ZONE } from "@/shared/lib/config";
import { loadOrError } from "@/shared/lib/errors";
import { LoadError } from "@/shared/ui/load-error";
import { PageShell } from "@/shared/ui/page-shell";

export const metadata: Metadata = { title: "Editar cafetería" };

export default function EditCafePage({ params }: PageProps<"/diario/cafeterias/[id]">) {
  return (
    <PageShell title="Editar cafetería">
      <Link href="/diario/cafeterias" className="text-coffee underline">
        ← Mis cafeterías
      </Link>
      <Suspense fallback={<p className="text-coffee">Cargando...</p>}>
        <CafeEditor params={params} />
      </Suspense>
    </PageShell>
  );
}

async function CafeEditor({ params }: Pick<PageProps<"/diario/cafeterias/[id]">, "params">) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();

  const result = await loadOrError(async () => {
    const cafes = await getCafeRepository();
    const menu = await getMenuRepository();
    const photos = await getPhotoRepository();
    const visits = await getVisitRepository();
    const happenings = await getHappeningRepository();
    return Promise.all([
      cafes.getById(id),
      cafes.listAttributeDefinitions(),
      menu.listCategories(),
      menu.listByCafe(id),
      photos.listForOwner("cafe", id),
      visits.listByCafe(id),
      happenings.listByCafe(id),
    ]);
  });
  if (result.error !== null) return <LoadError message={result.error} />;
  const [cafe, definitions, categories, items, cafePhotos, cafeVisits, cafeHappenings] = result.data;
  if (!cafe) notFound();

  return (
    <div className="flex flex-col gap-3">
      <h2 className="font-serif text-2xl">{cafe.name}</h2>
      {cafe.isPublished ? (
        <Link href={`/c/${cafe.slug}`} className="text-coffee underline">
          Ver ficha pública
        </Link>
      ) : null}
      <Section title={`Mis visitas (${cafeVisits.length})`} open={cafeVisits.length > 0}>
        <CafeJournal cafeId={cafe.id} visits={cafeVisits} />
      </Section>
      <Section title="Datos y ubicación" open={cafeVisits.length === 0}>
        <CafeForm cafe={cafe} />
      </Section>
      <Section title={`Horarios${cafe.hours.length ? "" : " (sin capturar)"}`}>
        <HoursEditor cafeId={cafe.id} initial={cafe.hours} />
      </Section>
      <Section title="Atributos">
        <AttributePicker cafeId={cafe.id} definitions={definitions} initial={cafe.attributes} />
      </Section>
      <Section title={`Menú (${items.length})`}>
        <MenuEditor cafeId={cafe.id} categories={categories} items={items} />
      </Section>
      <Section title="Importar menú (JSON)">
        <MenuImporter cafeId={cafe.id} categories={categories} items={items} />
      </Section>
      <Section title={`Eventos y promos (${cafeHappenings.length})`}>
        <HappeningEditor cafeId={cafe.id} items={cafeHappenings} now={toLocalMoment(new Date(), APP_TIME_ZONE)} />
      </Section>
      <Section title={`Fotos (${cafePhotos.length})`}>
        <PhotoManager ownerType="cafe" ownerId={cafe.id} photos={cafePhotos} />
      </Section>
    </div>
  );
}

function Section({ title, open, children }: { title: string; open?: boolean; children: ReactNode }) {
  return (
    <details open={open} className="group rounded-2xl border border-latte bg-white/70 p-4">
      <summary className="flex min-h-10 cursor-pointer items-center justify-between font-serif text-xl">
        {title}
        <span aria-hidden className="text-coffee transition group-open:rotate-180">
          ▾
        </span>
      </summary>
      <div className="mt-3">{children}</div>
    </details>
  );
}
