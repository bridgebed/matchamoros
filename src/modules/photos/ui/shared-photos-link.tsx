import { loadOrError } from "@/shared/lib/errors";
import { PanelLink } from "@/shared/ui/panel-link";
import { getPhotoRepository } from "../data";

/** Entrada desde el panel a las fotos que compartieron los usuarios. */
export async function SharedPhotosLink() {
  const { data: photos } = await loadOrError(async () => (await getPhotoRepository()).listShared());
  const waiting = photos?.filter((p) => !p.published).length;
  return (
    <PanelLink
      href="/diario/admin/fotos"
      title="Fotos compartidas"
      summary={waiting ? "Hay fotos por revisar" : "Las que ofrecen los usuarios para las fichas"}
      count={waiting}
    />
  );
}
