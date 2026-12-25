import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { toLocalMoment } from "@/modules/cafes/domain";
import { getCafeRepository } from "@/modules/cafes/server";
import { UsersPanel } from "@/modules/users";
import { getUserRepository } from "@/modules/users/server";
import { isAdmin } from "@/shared/lib/actions";
import { APP_TIME_ZONE } from "@/shared/lib/config";
import { loadOrError } from "@/shared/lib/errors";
import { LoadError } from "@/shared/ui/load-error";
import { PageShell } from "@/shared/ui/page-shell";
import { ToastProvider } from "@/shared/ui/toast";
import { SkeletonList } from "@/shared/ui/skeleton";

export const metadata: Metadata = { title: "Usuarios" };

export default function UsersPage() {
  return (
    <ToastProvider>
      <PageShell title="Usuarios" back={{ href: "/diario/admin", label: "Administración" }}>
        <Suspense fallback={<SkeletonList label="Cargando usuarios..." />}>
          <Users />
        </Suspense>
      </PageShell>
    </ToastProvider>
  );
}

async function Users() {
  const { data, error } = await loadOrError(async () => {
    if (!(await isAdmin())) return null;
    const users = await getUserRepository();
    return Promise.all([users.list(), users.listAssignments(), (await getCafeRepository()).listForAdmin()]);
  });
  if (error !== null) return <LoadError message={error} />;
  if (!data) redirect("/diario");
  const [users, assignments, cafes] = data;
  const options = cafes.map((c) => ({ id: c.id, name: c.name, neighborhood: c.neighborhood }));
  return <UsersPanel users={users} assignments={assignments} cafes={options} today={toLocalMoment(new Date(), APP_TIME_ZONE).date} />;
}
