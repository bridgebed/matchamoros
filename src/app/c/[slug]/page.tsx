import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { toLocalMoment } from "@/modules/cafes/domain";
import { CafeProfile } from "@/modules/directory";
import { loadDirectory } from "@/modules/directory/server";
import { APP_TIME_ZONE } from "@/shared/lib/config";
import { PageShell } from "@/shared/ui/page-shell";

async function findCafe(slug: string) {
  const data = await loadDirectory();
  return { data, cafe: data.cafes.find((c) => c.slug === slug) ?? null };
}

export async function generateMetadata({ params }: PageProps<"/c/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  try {
    const { cafe } = await findCafe(slug);
    if (!cafe) return { title: "Cafetería" };
    return {
      title: cafe.name,
      description: [cafe.neighborhood, cafe.city, cafe.description].filter(Boolean).join(" · ").slice(0, 160),
      openGraph: cafe.photos[0] ? { images: [cafe.photos[0].url] } : undefined,
    };
  } catch {
    return { title: "Cafetería" };
  }
}

export default function PublicCafePage({ params, searchParams }: PageProps<"/c/[slug]">) {
  return (
    <PageShell title="Cafetería">
      <Link href="/directorio" className="text-coffee underline">
        ← Directorio
      </Link>
      <Suspense fallback={<p className="text-coffee">Preparando la ficha...</p>}>
        <Profile params={params} searchParams={searchParams} />
      </Suspense>
    </PageShell>
  );
}

async function Profile({ params, searchParams }: Pick<PageProps<"/c/[slug]">, "params" | "searchParams">) {
  const [{ slug }, { suerte }] = await Promise.all([params, searchParams]);
  await connection();
  const { data, cafe } = await findCafe(slug);
  if (!cafe) notFound();
  return (
    <>
      {suerte ? (
        <p role="status" className="rounded-2xl bg-matcha/15 p-3 font-semibold text-espresso">
          🍀 ¡Te tocó {cafe.name}! Está abierta ahora.
        </p>
      ) : null}
      <CafeProfile
        cafe={cafe}
        now={toLocalMoment(new Date(), APP_TIME_ZONE)}
        attributes={data.attributes}
        categories={data.categories}
      />
    </>
  );
}
