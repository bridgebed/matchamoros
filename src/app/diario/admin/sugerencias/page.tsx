import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { toLocalMoment } from "@/modules/cafes/domain";
import { SuggestionReview } from "@/modules/suggestions";
import { getSuggestionRepository } from "@/modules/suggestions/server";
import { isAdmin } from "@/shared/lib/actions";
import { APP_TIME_ZONE } from "@/shared/lib/config";
import { loadOrError } from "@/shared/lib/errors";
import { LoadError } from "@/shared/ui/load-error";
import { PageShell } from "@/shared/ui/page-shell";
import { SkeletonList } from "@/shared/ui/skeleton";
import { ToastProvider } from "@/shared/ui/toast";

export const metadata: Metadata = { title: "Sugerencias" };

export default function SuggestionsPage() {
  return (
    <ToastProvider>
      <PageShell title="Sugerencias" back={{ href: "/diario/admin", label: "Administración" }}>
        <Suspense fallback={<SkeletonList label="Cargando sugerencias..." itemClassName="h-64" count={2} />}>
          <PendingSuggestions />
        </Suspense>
      </PageShell>
    </ToastProvider>
  );
}

async function PendingSuggestions() {
  const { data, error } = await loadOrError(async () => {
    if (!(await isAdmin())) return null;
    const repository = await getSuggestionRepository();
    return Promise.all([repository.listPendingCafes(), repository.listPending()]);
  });
  if (error !== null) return <LoadError message={error} />;
  if (!data) redirect("/diario");
  const [cafes, changes] = data;
  return <SuggestionReview cafes={cafes} changes={changes} today={toLocalMoment(new Date(), APP_TIME_ZONE).date} />;
}
