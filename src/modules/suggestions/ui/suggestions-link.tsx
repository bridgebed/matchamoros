import { loadOrError } from "@/shared/lib/errors";
import { PanelLink } from "@/shared/ui/panel-link";
import { getSuggestionRepository } from "../data";

/** Entrada desde el panel a lo que la gente sugiere cambiar en las fichas. */
export async function SuggestionsLink() {
  const { data: waiting } = await loadOrError(async () => (await getSuggestionRepository()).countPending());
  return (
    <PanelLink
      href="/diario/admin/sugerencias"
      title="Sugerencias"
      summary={waiting ? "Hay cambios por revisar" : "Lo que la gente avisa que falta o está mal en las fichas"}
      count={waiting}
    />
  );
}
