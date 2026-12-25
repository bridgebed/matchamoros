import { NamedIcon } from "@/shared/ui/named-icon";
import type { AttributesInput } from "../domain/schemas";
import type { AttributeDefinition } from "../data/cafe-repository";

const MAX_CHIPS = 4;

/** Las primeras características de una cafetería y cuántas más tiene. */
export function AttributeChips({ marked, values }: { marked: AttributeDefinition[]; values: AttributesInput }) {
  const hidden = marked.length - MAX_CHIPS;
  return (
    <span className="mt-1 flex flex-wrap gap-1.5">
      {marked.slice(0, MAX_CHIPS).map((d) => (
        <span key={d.key} className="inline-flex items-center gap-1 rounded-full bg-leaf px-2.5 py-0.5 text-xs font-bold text-ink">
          <NamedIcon icon={d.icon} size={14} />
          {d.type === "boolean" ? d.label : String(values[d.key])}
        </span>
      ))}
      {hidden > 0 ? <span className="rounded-full bg-leaf px-2.5 py-0.5 text-xs font-bold text-ink">+{hidden}</span> : null}
    </span>
  );
}
