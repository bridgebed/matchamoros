import { loadOrError } from "@/shared/lib/errors";
import { PanelLink } from "@/shared/ui/panel-link";
import { getSuggestionRepository } from "../data";

/** Entrada desde el panel a los cambios y las cafeterías nuevas que sugiere la gente. */
export async function SuggestionsLink() {
  const { data: waiting } = await loadOrError(async () => (await getSuggestionRepository()).countPending());
  return (
    <PanelLink
      href="/diario/admin/sugerencias"
      title="Sugerencias"
      summary={waiting ? "Hay sugerencias por revisar" : "Cambios y cafeterías nuevas que sugiere la gente"}
      count={waiting}
    />
  );
}
