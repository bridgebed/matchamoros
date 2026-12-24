"use client";

import { useState, type ReactNode } from "react";
import { includes, PLAN_FEATURES, type Plan, type PlanFeature } from "@/modules/plans/domain";
import { createClient } from "@/shared/lib/supabase/client";
import type { ActionResult } from "@/shared/lib/errors";
import { Button, StatusMessage, TextInput } from "@/shared/ui/form";
import { CheckIcon } from "@/shared/ui/icons";
import { NamedIcon } from "@/shared/ui/named-icon";
import { SheetFooter, useSheet } from "@/shared/ui/sheet";
import { useActionFeedback } from "@/shared/ui/use-action-feedback";
import { saveCafeStyle } from "../actions/style-actions";
import { LogoStorage, type SavedStyle } from "../data/style-repository";
import { CAFE_COLORS, CAFE_SEALS, MAX_HIGHLIGHTS, MAX_TAGLINE, limitToPlan, toggleHighlight, type CafeStyle } from "../domain/style";
import { CafeBadge, SealIcon } from "./cafe-badge";
import { LogoPicker, type LogoChange } from "./logo-picker";

/** Lo que se puede destacar: características que la cafetería ya tiene marcadas. */
export interface HighlightOption {
  key: string;
  label: string;
  icon: string | null;
}

/** Logotipo, color, sello, frase y destacados de la ficha pública, con vista previa. */
export function StyleEditor({
  cafeId,
  name,
  coverUrl,
  options,
  saved,
  plan,
}: {
  cafeId: string;
  name: string;
  coverUrl: string | null;
  options: HighlightOption[];
  saved: SavedStyle;
  /** Lo que su nivel no incluye no se puede editar ni sale en la vista previa. */
  plan: Plan;
}) {
  const [style, setStyle] = useState<CafeStyle>(() => ({
    ...saved.style,
    // Lo que ya no tiene la cafetería no se ve en la ficha ni debe ocupar un lugar.
    highlights: saved.style.highlights.filter((key) => options.some((o) => o.key === key)),
  }));
  const [logo, setLogo] = useState<LogoChange>({ type: "keep" });
  const { pending, result, run } = useActionFeedback();
  const sheet = useSheet();
  const change = (changes: Partial<CafeStyle>) => setStyle((s) => ({ ...s, ...changes }));
  const logoUrl = logo.type === "replace" ? logo.previewUrl : logo.type === "keep" ? saved.logoUrl : null;
  const shown = limitToPlan({ ...style, logoUrl }, plan);
  const has = (feature: PlanFeature) => includes(plan, feature);
  const locked = PLAN_FEATURES.filter((f) => f.group === "style" && !has(f.key)).map((f) => f.label.toLowerCase());
  const full = style.highlights.length >= MAX_HIGHLIGHTS;

  /** Sube el logotipo nuevo, guarda y borra el que ya no se usa. */
  async function save(): Promise<ActionResult> {
    const storage = new LogoStorage(createClient());
    let uploaded: string | null = null;
    try {
      if (logo.type === "replace") uploaded = await storage.upload(cafeId, logo.blob);
      const saveResult = await saveCafeStyle(cafeId, style, logo.type === "keep" ? saved.logoPath : uploaded);
      const unused = saveResult.ok ? (logo.type === "keep" ? null : saved.logoPath) : uploaded;
      if (unused) await storage.remove(unused).catch(() => undefined);
      return saveResult;
    } catch (e) {
      // Se cortó la conexión: si alcanzó a guardarse, el archivo hace falta; por eso no se borra.
      return { ok: false, error: e instanceof Error && !uploaded ? e.message : "No se pudo guardar. Revisa tu conexión e intenta de nuevo." };
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <section aria-label="Vista previa" data-cafe-color={shown.color}>
        <div className="overflow-hidden rounded-3xl bg-card shadow-soft">
          <div className="h-24 bg-forest">
            {/* eslint-disable-next-line @next/next/no-img-element -- ya viene comprimida y servida por Supabase */}
            {coverUrl ? <img src={coverUrl} alt="" className="size-full object-cover" /> : null}
          </div>
          <div className="flex items-end gap-3 px-4 pb-4">
            <CafeBadge logoUrl={shown.logoUrl} seal={shown.seal} name={name} className="-mt-6 size-16" />
            <div className="min-w-0 flex-1 pt-2">
              <p className="font-serif text-lg font-semibold leading-tight">{name}</p>
              {shown.tagline.trim() ? <p className="font-serif text-sm italic text-forest">{shown.tagline}</p> : null}
            </div>
          </div>
        </div>
        <p className="mt-2 text-center text-sm">Así se verá arriba de su ficha</p>
      </section>

      {locked.length > 0 ? (
        <p className="rounded-2xl bg-cream p-4 text-sm">
          El nivel {plan.label} no incluye: {locked.join(", ")}. Lo que ya estaba guardado se conserva.
        </p>
      ) : null}

      {has("logo") ? (
        <LogoPicker currentUrl={saved.logoUrl} seal={shown.seal} name={name} change={logo} onChange={setLogo} disabled={pending} />
      ) : null}

      {has("color") ? (
        <fieldset>
          <Legend>Color</Legend>
          <div className="grid grid-cols-4 gap-y-3">
            {CAFE_COLORS.map(({ key, label }) => {
              const checked = style.color === key;
              return (
                <label
                  key={key}
                  data-cafe-color={key}
                  className="flex cursor-pointer flex-col items-center gap-1.5 rounded-2xl py-1 text-sm font-bold has-focus-visible:outline-2 has-focus-visible:outline-forest"
                >
                  <input type="radio" name="cafe-color" className="sr-only" checked={checked} onChange={() => change({ color: key })} />
                  <span
                    aria-hidden
                    className={`flex size-12 items-center justify-center rounded-full bg-forest text-paper ring-offset-paper ${
                      checked ? "ring-2 ring-forest ring-offset-3" : "ring-4 ring-inset ring-leaf"
                    }`}
                  >
                    {checked ? <CheckIcon size={20} /> : null}
                  </span>
                  {label}
                </label>
              );
            })}
          </div>
        </fieldset>
      ) : null}

      {has("seal") ? (
        <fieldset data-cafe-color={shown.color}>
          <Legend>Sello</Legend>
          <div className="grid grid-cols-4 justify-items-center gap-y-3">
            {CAFE_SEALS.map(({ key, label }) => {
              const checked = style.seal === key;
              return (
                <label
                  key={key}
                  className={`flex size-13 cursor-pointer items-center justify-center rounded-full border-[1.5px] has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-forest ${
                    checked ? "border-forest bg-forest text-paper" : "border-latte bg-card text-forest"
                  }`}
                >
                  <input type="radio" name="cafe-seal" className="sr-only" checked={checked} onChange={() => change({ seal: key })} />
                  <SealIcon seal={key} size={24} />
                  <span className="sr-only">{label}</span>
                </label>
              );
            })}
          </div>
          <p className="mt-2 text-sm text-ink">Sale mientras no haya logotipo y en la portada si no tiene fotos.</p>
        </fieldset>
      ) : null}

      {has("tagline") ? (
        <div className="flex flex-col gap-2">
          <label htmlFor="cafe-tagline" className="font-serif text-xl font-semibold">
            Frase corta
          </label>
          <TextInput
            id="cafe-tagline"
            maxLength={MAX_TAGLINE}
            placeholder="Tostamos aquí, frente a la plaza"
            value={style.tagline}
            onChange={(e) => change({ tagline: e.target.value })}
          />
          <p className="flex justify-between gap-3 text-sm text-forest">
            <span>Lo que la hace distinta, en una línea</span>
            <span>
              {style.tagline.length}/{MAX_TAGLINE}
            </span>
          </p>
        </div>
      ) : null}

      {has("highlights") ? (
        <fieldset data-cafe-color={shown.color}>
          <Legend>Lo mejor de aquí</Legend>
          {options.length > 0 ? (
            <>
              <p className="-mt-1.5 mb-2.5 text-sm">Elige hasta {MAX_HIGHLIGHTS}, en orden. Salen grandes en la ficha.</p>
              <div className="flex flex-wrap gap-2">
                {options.map((o) => {
                  const position = style.highlights.indexOf(o.key) + 1;
                  return (
                    <button
                      key={o.key}
                      type="button"
                      aria-pressed={position > 0}
                      disabled={full && position === 0}
                      onClick={() => change({ highlights: toggleHighlight(style.highlights, o.key) })}
                      className={`inline-flex min-h-12 items-center gap-2 rounded-full border-[1.5px] pl-3 pr-4 text-sm font-extrabold disabled:opacity-50 ${
                        position ? "border-forest bg-forest text-paper" : "border-latte bg-card text-ink"
                      }`}
                    >
                      {position ? (
                        <span className="flex size-6 items-center justify-center rounded-full bg-paper text-xs text-forest">{position}</span>
                      ) : (
                        <NamedIcon icon={o.icon} size={18} />
                      )}
                      {o.label}
                    </button>
                  );
                })}
              </div>
            </>
          ) : (
            <p className="text-sm">Primero marca lo que tiene en «Cómo es» y aquí podrás destacar hasta {MAX_HIGHLIGHTS}.</p>
          )}
        </fieldset>
      ) : null}

      {/* La hoja es larga: el error se queda a la vista, justo arriba de los botones. */}
      {result && !result.ok ? (
        <div className="sticky bottom-24 z-10 bg-paper">
          <StatusMessage ok={false}>{result.error}</StatusMessage>
        </div>
      ) : null}
      <SheetFooter>
        <Button disabled={pending} onClick={() => run(save, () => sheet?.done("Estilo guardado"))}>
          {pending ? "Guardando..." : "Guardar estilo"}
        </Button>
      </SheetFooter>
    </div>
  );
}

const Legend = ({ children }: { children: ReactNode }) => <legend className="mb-2.5 font-serif text-xl font-semibold">{children}</legend>;
