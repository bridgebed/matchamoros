import Link from "next/link";
import { loadOrError } from "@/shared/lib/errors";
import { ChevronIcon } from "@/shared/ui/icons";
import { getUserRepository } from "../data";

/** Entrada a los usuarios desde el panel; resalta si hay solicitudes por revisar. */
export async function UsersLink() {
  const { data: requests } = await loadOrError(async () => (await getUserRepository()).countRequests());
  return (
    <Link href="/diario/admin/usuarios" className="flex min-h-16 items-center gap-3 rounded-3xl bg-card p-4 shadow-soft">
      <span className="flex-1">
        <span className="block font-extrabold">Usuarios</span>
        <span className="text-sm text-forest">
          {requests ? (requests === 1 ? "Hay una solicitud por revisar" : `Hay ${requests} solicitudes por revisar`) : "Quién puede usar el diario"}
        </span>
      </span>
      {requests ? <span className="rounded-full bg-clay/25 px-3 py-1 font-extrabold text-clay-ink">{requests}</span> : null}
      <ChevronIcon size={18} className="shrink-0 text-forest" />
    </Link>
  );
}
