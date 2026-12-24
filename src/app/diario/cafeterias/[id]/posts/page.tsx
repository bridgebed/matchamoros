import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { z } from "zod";
import { loadAdminCatalog } from "@/modules/admin/server";
import { limitToPlan } from "@/modules/cafe-style/domain";
import { getStyleRepository } from "@/modules/cafe-style/server";
import { toLocalMoment } from "@/modules/cafes/domain";
import { happeningStatus } from "@/modules/happenings/domain";
import { includes, planOf } from "@/modules/plans/domain";
import { getPlanRepository } from "@/modules/plans/server";
import { PostStudio } from "@/modules/posts";
import { getCafeRole } from "@/modules/users/server";
import { APP_TIME_ZONE, JOURNAL_HOME } from "@/shared/lib/config";
import { loadOrError } from "@/shared/lib/errors";
import { LoadError } from "@/shared/ui/load-error";
import { PageShell } from "@/shared/ui/page-shell";
import { ToastProvider } from "@/shared/ui/toast";

export const metadata: Metadata = { title: "Posts con tu marca" };

export default function BrandedPostsPage({ params }: PageProps<"/diario/cafeterias/[id]/posts">) {
  return (
    <ToastProvider>
      <Suspense
        fallback={
          <PageShell title="Posts con tu marca" back={{ href: JOURNAL_HOME, label: "Mi diario" }}>
            <div aria-hidden className="h-80 animate-pulse rounded-3xl bg-leaf motion-reduce:animate-none" />
          </PageShell>
        }
      >
        <Studio params={params} />
      </Suspense>
    </ToastProvider>
  );
}

/** Los mismos posts del panel, con el logotipo, el color y el Instagram de la cafetería. */
async function Studio({ params }: Pick<PageProps<"/diario/cafeterias/[id]/posts">, "params">) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const home = `/diario/cafeterias/${id}`;
  const { data, error } = await loadOrError(async () => {
    const [styles, plans] = await Promise.all([getStyleRepository(), getPlanRepository()]);
    return Promise.all([getCafeRole(id), loadAdminCatalog(), styles.getByCafe(id), plans.load(id)]);
  });
  if (error !== null) {
    return (
      <PageShell title="Posts con tu marca" back={{ href: home, label: "Tu ficha" }}>
        <LoadError message={error} />
      </PageShell>
    );
  }
  const [role, catalog, saved, plans] = data;
  if (!role) redirect(JOURNAL_HOME);
  const plan = planOf(plans, id);
  if (!includes(plan, "branded_posts")) redirect(home);
  const cafe = catalog.find((c) => c.id === id);
  if (!cafe) notFound();

  const now = toLocalMoment(new Date(), APP_TIME_ZONE);
  const { color, logoUrl } = limitToPlan({ ...saved.style, logoUrl: saved.logoUrl }, plan);
  return (
    <PageShell title="Posts con tu marca" eyebrow={cafe.name} back={{ href: home, label: "Tu ficha" }}>
      <PostStudio
        today={now.date}
        cafe={cafe}
        photos={cafe.photos}
        happenings={cafe.happenings.filter((h) => happeningStatus(h, now) !== null)}
        brand={{ color, logoUrl, name: cafe.instagram ? `@${cafe.instagram}` : cafe.name }}
      />
    </PageShell>
  );
}
