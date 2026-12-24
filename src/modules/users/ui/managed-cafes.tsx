import { loadOrError } from "@/shared/lib/errors";
import { LoadError } from "@/shared/ui/load-error";
import { PanelLink } from "@/shared/ui/panel-link";
import { getUserRepository } from "../data";

/** Entrada a las cafeterías que administra quien tiene la sesión. No muestra nada si no tiene ninguna. */
export async function ManagedCafeLinks() {
  const { data: managed, error } = await loadOrError(async () => (await getUserRepository()).listAssignments());
  if (error !== null) return <LoadError message={error} />;
  return managed.map((m) => (
    <PanelLink key={m.cafeId} href={`/diario/cafeterias/${m.cafeId}`} title={m.cafeName} summary="Administra su ficha: horario, menú, promos y fotos" />
  ));
}

/** En la ficha, para el administrador: quién más la edita. Se cambia en Usuarios. */
export async function CafeManagersLink({ cafeId }: { cafeId: string }) {
  const { data: managers } = await loadOrError(async () => (await getUserRepository()).listAssignments(cafeId));
  return (
    <PanelLink
      href="/diario/admin/usuarios"
      title="Quién la administra"
      summary={managers?.length ? `Tú y ${managers.map((m) => m.userName).join(", ")}` : "Solo tú. Asígnala a alguien en Usuarios"}
    />
  );
}
