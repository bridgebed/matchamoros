import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { loadAdminCatalog } from "@/modules/admin/server";
import { toLocalMoment } from "@/modules/cafes/domain";
import { happeningStatus } from "@/modules/happenings/domain";
import { PostDesk } from "@/modules/posts";
import { isAdmin } from "@/shared/lib/actions";
import { APP_TIME_ZONE } from "@/shared/lib/config";
import { loadOrError } from "@/shared/lib/errors";
import { LoadError } from "@/shared/ui/load-error";
import { PageShell } from "@/shared/ui/page-shell";
import { ToastProvider } from "@/shared/ui/toast";

export const metadata: Metadata = { title: "Crear posts" };

export default function PostsPage({ searchParams }: PageProps<"/diario/admin/posts">) {
  return (
    <ToastProvider>
      <PageShell title="Crear posts" back={{ href: "/diario/admin", label: "Administración" }}>
        <Suspense fallback={<div aria-hidden className="h-80 animate-pulse rounded-3xl bg-leaf motion-reduce:animate-none" />}>
          <Desk searchParams={searchParams} />
        </Suspense>
      </PageShell>
    </ToastProvider>
  );
}

/** `?cafe=<id>&promo=<id>` (o `promo=horario`, `menu` o `aviso`) abre la pantalla con eso ya elegido. */
async function Desk({ searchParams }: Pick<PageProps<"/diario/admin/posts">, "searchParams">) {
  const { cafe, promo } = await searchParams;
  const { data, error } = await loadOrError(() => Promise.all([isAdmin(), loadAdminCatalog()]));
  if (error !== null) return <LoadError message={error} />;
  const [admin, catalog] = data;
  if (!admin) redirect("/diario");

  const now = toLocalMoment(new Date(), APP_TIME_ZONE);
  const cafes = catalog
    .filter((c) => c.status !== "closed")
    .map((c) => ({ ...c, happenings: c.happenings.filter((h) => happeningStatus(h, now) !== null) }));
  const one = (value: string | string[] | undefined) => (typeof value === "string" ? value : undefined);
  return <PostDesk today={now.date} cafes={cafes} initialCafeId={one(cafe)} initialTopic={one(promo)} />;
}
