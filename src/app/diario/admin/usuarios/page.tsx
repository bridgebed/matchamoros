import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { toLocalMoment } from "@/modules/cafes/domain";
import { UsersPanel } from "@/modules/users";
import { getUserRepository } from "@/modules/users/server";
import { isAdmin } from "@/shared/lib/actions";
import { APP_TIME_ZONE } from "@/shared/lib/config";
import { loadOrError } from "@/shared/lib/errors";
import { LoadError } from "@/shared/ui/load-error";
import { PageShell } from "@/shared/ui/page-shell";
import { ToastProvider } from "@/shared/ui/toast";

export const metadata: Metadata = { title: "Usuarios" };

export default function UsersPage() {
  return (
    <ToastProvider>
      <PageShell title="Usuarios" back={{ href: "/diario/admin", label: "Administración" }}>
        <Suspense fallback={<p className="text-forest">Cargando usuarios...</p>}>
          <Users />
        </Suspense>
      </PageShell>
    </ToastProvider>
  );
}

async function Users() {
  const { data, error } = await loadOrError(async () => ((await isAdmin()) ? (await getUserRepository()).list() : null));
  if (error !== null) return <LoadError message={error} />;
  if (!data) redirect("/diario");
  return <UsersPanel users={data} today={toLocalMoment(new Date(), APP_TIME_ZONE).date} />;
}
