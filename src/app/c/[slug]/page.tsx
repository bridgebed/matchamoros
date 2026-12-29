import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { QuickEditMenu } from "@/modules/cafes";
import { BackToDirectory, LiveCafeProfile, ProfileCover } from "@/modules/directory";
import { otherBranches } from "@/modules/directory/domain";
import { loadDirectory, serverNow } from "@/modules/directory/server";
import { LoyaltyStrip } from "@/modules/loyalty";
import { loadLoyaltyPrograms } from "@/modules/loyalty/server";
import { CafeJournalStrip } from "@/modules/journal";
import { getVisitRepository } from "@/modules/journal/server";
import { TrackView } from "@/modules/stats";
import { SuggestChange } from "@/modules/suggestions";
import { getCafeRole } from "@/modules/users/server";
import { getAccess } from "@/shared/lib/actions";
import { loadOrError } from "@/shared/lib/errors";
import { DiceIcon } from "@/shared/ui/icons";
import { PageFrame } from "@/shared/ui/page-shell";
import { ToastProvider } from "@/shared/ui/toast";

async function findCafe(slug: string) {
  const data = await loadDirectory();
  return { data, cafe: data.cafes.find((c) => c.slug === slug) ?? null };
}

export async function generateMetadata({ params }: PageProps<"/c/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  try {
    const { cafe } = await findCafe(slug);
    if (!cafe) return { title: "Cafetería" };
    const image = cafe.photos[0]?.url ?? cafe.branding.logoUrl;
    return {
      title: cafe.name,
      description: [cafe.neighborhood, cafe.city, cafe.description].filter(Boolean).join(" · ").slice(0, 160),
      openGraph: image ? { images: [image] } : undefined,
    };
  } catch {
    return { title: "Cafetería" };
  }
}

export default function PublicCafePage({ params, searchParams }: PageProps<"/c/[slug]">) {
  return (
    <ToastProvider>
      <PageFrame bleed>
        <main>
          <Suspense fallback={<ProfileSkeleton />}>
            <Profile params={params} searchParams={searchParams} />
          </Suspense>
        </main>
      </PageFrame>
    </ToastProvider>
  );
}

/** Misma forma que la ficha, para que nada brinque al llegar los datos. */
function ProfileSkeleton() {
  return (
    <>
      <ProfileCover back={<BackToDirectory iconOnly />}>
        {/* Neutro: todavía no se sabe el color de la cafetería. */}
        <div className="size-full animate-pulse bg-latte" />
      </ProfileCover>
      <p role="status" className="relative -mt-10 min-h-52 rounded-3xl bg-card p-5 text-forest shadow-soft lg:mx-6">
        Preparando la ficha...
      </p>
    </>
  );
}

async function Profile({ params, searchParams }: Pick<PageProps<"/c/[slug]">, "params" | "searchParams">) {
  const [{ slug }, { suerte }] = await Promise.all([params, searchParams]);
  const { data, cafe } = await findCafe(slug);
  if (!cafe) notFound();
  const loyalty = (await loadLoyaltyPrograms()).find((p) => p.cafeId === cafe.id);
  return (
    <>
      <TrackView cafeId={cafe.id} />
      <LiveCafeProfile
        cafe={cafe}
        branches={otherBranches(cafe, data.cafes)}
        serverNow={serverNow()}
        attributes={data.attributes}
        categories={data.categories}
        back={<BackToDirectory iconOnly />}
        edit={
          <Suspense fallback={null}>
            <EditMenu cafe={{ id: cafe.id, name: cafe.name }} />
          </Suspense>
        }
        notice={
          suerte ? (
            <p role="status" className="flex items-center gap-2 self-start rounded-full bg-clay px-3.5 py-1.5 text-sm font-extrabold text-clay-ink">
              <DiceIcon size={18} />
              ¡Te tocó esta! Está abierta ahora.
            </p>
          ) : null
        }
        loyalty={loyalty ? <LoyaltyStrip program={loyalty} /> : null}
        journal={
          <Suspense fallback={null}>
            <OwnJournal cafeId={cafe.id} />
          </Suspense>
        }
        suggest={
          <SuggestChange
            cafe={{ id: cafe.id, name: cafe.name }}
            // A una que ya cerró no se le pide nada.
            missing={{ hours: cafe.status !== "closed" && cafe.hours.length === 0, menu: cafe.status !== "closed" && cafe.menu.length === 0 }}
          />
        }
      />
    </>
  );
}

/** Solo para el administrador y sus encargados; si no se puede revisar el permiso, la ficha pública sigue igual. */
async function EditMenu({ cafe }: { cafe: { id: string; name: string } }) {
  const { data: role } = await loadOrError(() => getCafeRole(cafe.id));
  return role ? <QuickEditMenu cafe={cafe} /> : null;
}

/** Solo para quien usa el diario; si el diario no carga, la ficha pública sigue igual. */
async function OwnJournal({ cafeId }: { cafeId: string }) {
  const { data: access } = await loadOrError(getAccess);
  if (access !== "admin" && access !== "member") return null;
  const { data: visits, error } = await loadOrError(async () => (await getVisitRepository()).listByCafe(cafeId));
  return error === null ? <CafeJournalStrip cafeId={cafeId} visits={visits} /> : null;
}
