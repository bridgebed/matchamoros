"use client";

import { normalizeText } from "@/shared/lib/text";
import { TextArea, TextInput } from "@/shared/ui/form";
import { TrashIcon } from "@/shared/ui/icons";
import type { MenuOption } from "../actions/visit-actions";
import { TASTING_SCALES } from "../domain/schemas";
import { ScoreInput } from "./score-input";
import type { TastingDraft } from "./visit-draft";

type Scale = (typeof TASTING_SCALES)[number]["key"];

/** Algo que probaste: se escribe o se elige del menú, y se califica. */
export function TastingFields({
  index,
  tasting,
  menu,
  errors,
  onChange,
  onRemove,
}: {
  index: number;
  tasting: TastingDraft;
  menu: MenuOption[];
  errors: Record<string, string[]>;
  onChange: (patch: Partial<TastingDraft>) => void;
  /** Sin él no se puede quitar (el único renglón). */
  onRemove?: () => void;
}) {
  const prefix = `tastings.${index}`;
  const picked = menu.find((m) => m.id === tasting.menuItemId);
  // Una cata vieja puede ser de un producto que ya no está en el menú.
  const name = tasting.menuItemId ? (picked?.name ?? tasting.freeName) : tasting.freeName;
  const wanted = normalizeText(name);
  const suggestions = tasting.menuItemId ? [] : menu.filter((m) => normalizeText(m.name).includes(wanted)).slice(0, 6);
  const hasDetails = TASTING_SCALES.some((s) => tasting[s.key] !== null) || tasting.flavorNotes || tasting.notes;
  return (
    <div className="flex flex-col gap-3 rounded-3xl bg-card p-4 shadow-soft">
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={`${prefix}.name`} className="font-extrabold">
          {index === 0 ? "¿Qué pediste?" : "¿Qué más?"}
        </label>
        {onRemove ? (
          <button type="button" aria-label="Quitar" onClick={onRemove} className="flex size-11 items-center justify-center rounded-full text-forest">
            <TrashIcon size={20} />
          </button>
        ) : null}
      </div>
      <TextInput
        id={`${prefix}.name`}
        value={name}
        autoComplete="off"
        maxLength={120}
        onChange={(e) => onChange({ freeName: e.target.value, menuItemId: "" })}
        onKeyDown={(e) => e.key === "Enter" && e.preventDefault()}
        placeholder="Latte de avena, croissant..."
      />
      {suggestions.length > 0 ? (
        <ul aria-label="Del menú" className="flex flex-wrap gap-2">
          {suggestions.map((m) => (
            <li key={m.id}>
              <button
                type="button"
                onClick={() => onChange({ menuItemId: m.id, freeName: m.name })}
                className="min-h-11 rounded-full border border-latte bg-card px-4 text-sm font-bold text-forest"
              >
                {m.name}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      {errors[`${prefix}.freeName`]?.map((e) => (
        <p key={e} className="text-sm text-red-700">
          {e}
        </p>
      ))}

      <ScoreInput name={`${prefix}.score`} label="¿Qué tal?" words value={tasting.score} onChange={(v) => onChange({ score: v })} />
      {errors[`${prefix}.score`] ? <p className="text-sm text-red-700">Califícalo de 1 a 5.</p> : null}

      <div className="flex items-center justify-between gap-2">
        <span className="text-ink">¿Lo volverías a pedir?</span>
        <span className="flex gap-2">
          {([true, false] as const).map((v) => (
            <button
              key={String(v)}
              type="button"
              aria-pressed={tasting.wouldOrderAgain === v}
              onClick={() => onChange({ wouldOrderAgain: tasting.wouldOrderAgain === v ? null : v })}
              className={`min-h-11 rounded-full border px-5 text-sm font-semibold ${
                tasting.wouldOrderAgain === v ? "border-forest bg-forest text-paper" : "border-latte bg-card text-forest"
              }`}
            >
              {v ? "Sí" : "No"}
            </button>
          ))}
        </span>
      </div>

      <details open={Boolean(hasDetails)}>
        <summary className="min-h-11 cursor-pointer py-2 font-semibold text-forest">Ponerme exigente: acidez, cuerpo, sabores</summary>
        <div className="flex flex-col gap-1">
          {TASTING_SCALES.map((s) => (
            <ScoreInput
              key={s.key}
              name={`${prefix}.${s.key}`}
              label={s.label}
              value={tasting[s.key as Scale]}
              onChange={(v) => onChange({ [s.key]: v } as Partial<TastingDraft>)}
            />
          ))}
          <TextInput
            aria-label="Sabores"
            value={tasting.flavorNotes}
            onChange={(e) => onChange({ flavorNotes: e.target.value })}
            placeholder="Sabores: chocolate, nuez, cítrico"
            className="mt-2"
          />
          <TextArea
            aria-label="Notas de la cata"
            rows={2}
            value={tasting.notes}
            onChange={(e) => onChange({ notes: e.target.value })}
            placeholder="Notas"
            className="mt-2"
          />
        </div>
      </details>
    </div>
  );
}
