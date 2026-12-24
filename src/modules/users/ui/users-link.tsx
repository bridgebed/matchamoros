import { loadOrError } from "@/shared/lib/errors";
import { PanelLink } from "@/shared/ui/panel-link";
import { getUserRepository } from "../data";

/** Entrada a los usuarios desde el panel; resalta si hay solicitudes por revisar. */
export async function UsersLink() {
  const { data: requests } = await loadOrError(async () => (await getUserRepository()).countRequests());
  return (
    <PanelLink
      href="/diario/admin/usuarios"
      title="Usuarios"
      summary={requests ? "Hay solicitudes por revisar" : "Quién puede usar el diario"}
      count={requests}
    />
  );
}
