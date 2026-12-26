"use client";

import { useState } from "react";
import { DAY_NAME, WEEK_ORDER } from "@/modules/cafes/domain";
import { Button, Field, Select, StatusMessage, TextInput } from "@/shared/ui/form";
import { SheetFooter, useSheet } from "@/shared/ui/sheet";
import { Switch } from "@/shared/ui/switch";
import { useActionFeedback } from "@/shared/ui/use-action-feedback";
import { saveProgram } from "../actions/desk-actions";
import { CARD_COLORS, clampMidAt, DEFAULT_PROGRAM, GOAL_MAX, GOAL_MIN, REWARD_DAYS, type ProgramInput } from "../domain";
import { COLOR_STYLES, STAMP_OPTIONS, StampIcon } from "./card-art";
import { LoyaltyCard } from "./loyalty-card";

type Draft = Omit<ProgramInput, "minPurchase"> & { minPurchase: string };

const EXAMPLE_STAMPS = 3;

/** La cafetería arma su tarjeta con la vista previa a la mano. `campaigns`: segundo premio y doble sello (nivel Pro). */
export function ProgramEditor({
  cafeId,
  cafeName,
  program,
  campaigns,
}: {
  cafeId: string;
  cafeName: string;
  program: ProgramInput | null;
  campaigns: boolean;
}) {
  const start = program ?? DEFAULT_PROGRAM;
  const [draft, setDraft] = useState<Draft>({ ...start, minPurchase: start.minPurchase === null ? "" : String(start.minPurchase) });
  const { pending, result, run } = useActionFeedback();
  const sheet = useSheet();
  const change = (changes: Partial<Draft>) => setDraft((d) => ({ ...d, ...changes }));
  const errors = result && !result.ok ? (result.fieldErrors ?? {}) : {};
  const setGoal = (goal: number) => change({ goal, midAt: draft.midAt === null ? null : clampMidAt(draft.midAt, goal) });

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        run(() => saveProgram(cafeId, draft), () => sheet?.done(draft.isActive ? "Tarjeta guardada" : "Tarjeta en pausa"));
      }}
      className="flex flex-col gap-5"
    >
      <LoyaltyCard card={{ ...draft, name: cafeName, midAt: campaigns ? draft.midAt : null, stamps: EXAMPLE_STAMPS }} />

      <fieldset className="flex flex-col gap-3">
        <legend className="mb-2 font-serif text-xl font-semibold">Diseño</legend>
        <div role="radiogroup" aria-label="Color" className="flex justify-between">
          {CARD_COLORS.map((color) => (
            <label key={color} className="cursor-pointer rounded-full border-3 border-transparent p-1 has-checked:border-ink has-focus-visible:outline-2 has-focus-visible:outline-forest">
              <input type="radio" name="color" checked={draft.color === color} onChange={() => change({ color })} className="sr-only" aria-label={COLOR_STYLES[color].label} />
              <span className={`block size-11 rounded-full border border-latte ${COLOR_STYLES[color].swatch}`} />
            </label>
          ))}
        </div>
        <div role="radiogroup" aria-label="Sello" className="grid grid-cols-4 gap-2">
          {STAMP_OPTIONS.map(({ value, label }) => (
            <label
              key={value}
              className="flex min-h-18 cursor-pointer flex-col items-center justify-center gap-1 rounded-2xl bg-cream text-sm font-bold has-checked:bg-forest has-checked:text-paper has-focus-visible:outline-2 has-focus-visible:outline-forest"
            >
              <input type="radio" name="stamp" checked={draft.stamp === value} onChange={() => change({ stamp: value })} className="sr-only" />
              <StampIcon stamp={value} />
              {label}
            </label>
          ))}
        </div>
        <Field label="Frase (opcional)" htmlFor="lp-tagline" errors={errors.tagline}>
          <TextInput id="lp-tagline" value={draft.tagline ?? ""} onChange={(e) => change({ tagline: e.target.value })} maxLength={60} placeholder="Gracias por volver" />
        </Field>
      </fieldset>

      <fieldset className="flex flex-col gap-3">
        <legend className="mb-2 font-serif text-xl font-semibold">Premios</legend>
        <Stepper label="Visitas para completarla" value={draft.goal} min={GOAL_MIN} max={GOAL_MAX} onChange={setGoal} />
        <Field label="Premio al completarla" htmlFor="lp-reward" errors={errors.reward}>
          <TextInput id="lp-reward" value={draft.reward} onChange={(e) => change({ reward: e.target.value })} maxLength={60} required placeholder="Un café americano gratis" />
        </Field>
        {campaigns ? (
          <>
            <div className="flex items-center justify-between gap-3">
              <span className="font-semibold">Otro premio en el camino</span>
              <Switch
                hideLabel
                label="Otro premio en el camino"
                checked={draft.midAt !== null}
                onChange={(on) => change({ midAt: on ? Math.floor(draft.goal / 2) : null })}
              />
            </div>
            {draft.midAt !== null ? (
              <>
                <Stepper label="En la visita" value={draft.midAt} min={1} max={draft.goal - 1} onChange={(midAt) => change({ midAt })} />
                <Field label="Premio" htmlFor="lp-mid" errors={errors.midReward}>
                  <TextInput id="lp-mid" value={draft.midReward ?? ""} onChange={(e) => change({ midReward: e.target.value })} maxLength={60} required placeholder="Una galleta gratis" />
                </Field>
              </>
            ) : null}
          </>
        ) : (
          <p className="text-sm text-forest">Con el nivel Pro puedes agregar otro premio en el camino y un día de doble sello.</p>
        )}
      </fieldset>

      <fieldset className="flex flex-col gap-3">
        <legend className="mb-2 font-serif text-xl font-semibold">Reglas</legend>
        <Stepper label="Sellos por persona al día" value={draft.dailyMax} min={1} max={5} onChange={(dailyMax) => change({ dailyMax })} />
        <Field label="Compra mínima (opcional)" htmlFor="lp-min" errors={errors.minPurchase}>
          <TextInput id="lp-min" type="number" inputMode="decimal" min={1} value={draft.minPurchase} onChange={(e) => change({ minPurchase: e.target.value })} placeholder="$" />
        </Field>
        <Field label="El premio vence" htmlFor="lp-days">
          <Select id="lp-days" value={draft.rewardDays ?? ""} onChange={(e) => change({ rewardDays: e.target.value ? Number(e.target.value) : null })}>
            {REWARD_DAYS.map((d) => (
              <option key={d} value={d}>
                A los {d} días
              </option>
            ))}
            <option value="">Nunca</option>
          </Select>
        </Field>
        {campaigns ? (
          <Field label="Día de doble sello" htmlFor="lp-double">
            <Select id="lp-double" value={draft.doubleWeekday ?? ""} onChange={(e) => change({ doubleWeekday: e.target.value ? Number(e.target.value) : null })}>
              <option value="">Ninguno</option>
              {WEEK_ORDER.map((d) => (
                <option key={d} value={d}>
                  {DAY_NAME[d]}
                </option>
              ))}
            </Select>
          </Field>
        ) : null}
        <div className="flex items-center justify-between gap-3">
          <span className="font-semibold">Tarjeta activa</span>
          <Switch hideLabel label="Tarjeta activa" checked={draft.isActive} onChange={(isActive) => change({ isActive })} />
        </div>
        <p className="text-sm text-forest">Si cambias premios o visitas, las tarjetas que ya tienen sellos terminan con lo anterior.</p>
      </fieldset>

      {result && !result.ok ? <StatusMessage ok={false}>{result.error}</StatusMessage> : null}
      <SheetFooter>
        <Button type="submit" disabled={pending}>
          {pending ? "Guardando..." : "Guardar y publicar"}
        </Button>
      </SheetFooter>
    </form>
  );
}

function Stepper({ label, value, min, max, onChange }: { label: string; value: number; min: number; max: number; onChange: (value: number) => void }) {
  const buttonClass = "size-12 rounded-full bg-cream text-2xl font-extrabold disabled:opacity-40";
  return (
    <div role="group" aria-label={label} className="flex items-center justify-between gap-3">
      <span className="font-semibold">{label}</span>
      <span className="flex items-center gap-2">
        <button type="button" aria-label="Menos" disabled={value <= min} onClick={() => onChange(value - 1)} className={buttonClass}>
          −
        </button>
        <output className="min-w-8 text-center text-xl font-extrabold">{value}</output>
        <button type="button" aria-label="Más" disabled={value >= max} onClick={() => onChange(value + 1)} className={buttonClass}>
          +
        </button>
      </span>
    </div>
  );
}
