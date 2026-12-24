"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { APP_TIME_ZONE } from "@/shared/lib/config";
import { fromLocalInputValue, toLocalInputValue } from "@/shared/lib/datetime";
import { Button, Field, Select, StatusMessage, TextArea, TextInput } from "@/shared/ui/form";
import { useActionFeedback } from "@/shared/ui/use-action-feedback";
import { loadMenuOptions, saveVisit, type MenuOption } from "../actions/visit-actions";
import type { Mood, RatingDimension, Visit } from "../data/visit-repository";
import { TASTING_SCALES, WEATHERS } from "../domain/schemas";
import { parseFlavorNotes } from "../domain/summary";
import { idbOutbox } from "../offline/idb-outbox";
import { isNetworkError } from "../offline/outbox";
import { ChipPicker } from "./chip-picker";
import { ScoreInput } from "./score-input";

type Scale = (typeof TASTING_SCALES)[number]["key"];

interface TastingDraft {
  key: string;
  menuItemId: string;
  freeName: string;
  score: number | null;
  acidity: number | null;
  body: number | null;
  sweetness: number | null;
  flavorNotes: string;
  wouldOrderAgain: boolean | null;
  notes: string;
}

interface VisitDraft {
  id: string;
  cafeId: string;
  visitedAt: string;
  companions: string;
  mood: string;
  weather: string;
  spentMxn: string;
  notes: string;
  ratings: Record<string, number | null>;
  tastings: TastingDraft[];
}

let tastingSeq = 0;
const newTasting = (menuItemId = ""): TastingDraft => ({
  key: `t${++tastingSeq}`,
  menuItemId,
  freeName: "",
  score: null,
  acidity: null,
  body: null,
  sweetness: null,
  flavorNotes: "",
  wouldOrderAgain: null,
  notes: "",
});

function toDraft(visit: Visit, visitedAtLocal: string): VisitDraft {
  return {
    id: visit.id,
    cafeId: visit.cafeId,
    visitedAt: visitedAtLocal,
    companions: visit.companions ?? "",
    mood: visit.mood?.key ?? "",
    weather: visit.weather ?? "",
    spentMxn: visit.spentMxn === null ? "" : String(visit.spentMxn),
    notes: visit.notes ?? "",
    ratings: visit.ratings,
    tastings: visit.tastings.map((t) => ({
      key: t.id,
      menuItemId: t.menuItemId ?? "",
      freeName: t.freeName ?? "",
      score: t.score,
      acidity: t.acidity,
      body: t.body,
      sweetness: t.sweetness,
      flavorNotes: t.flavorNotes.join(", "),
      wouldOrderAgain: t.wouldOrderAgain,
      notes: t.notes ?? "",
    })),
  };
}

/** Payload para la acción: quita lo que el formulario usa solo para pintar. */
function toPayload(d: VisitDraft) {
  return {
    id: d.id,
    cafeId: d.cafeId,
    visitedAt: d.visitedAt,
    companions: d.companions,
    mood: d.mood,
    weather: d.weather,
    spentMxn: d.spentMxn,
    notes: d.notes,
    ratings: Object.fromEntries(Object.entries(d.ratings).filter(([, v]) => v !== null)),
    tastings: d.tastings.map((t) => ({
      menuItemId: t.menuItemId,
      freeName: t.menuItemId ? "" : t.freeName,
      score: t.score ?? 0,
      acidity: t.acidity,
      body: t.body,
      sweetness: t.sweetness,
      flavorNotes: parseFlavorNotes(t.flavorNotes),
      wouldOrderAgain: t.wouldOrderAgain,
      notes: t.notes,
    })),
  };
}

export interface VisitFormProps {
  cafes: { id: string; name: string }[];
  dimensions: RatingDimension[];
  moods: Mood[];
  /** Para una visita nueva: id generado de antemano y hora local actual. */
  newVisit?: { id: string; visitedAt: string; cafeId?: string };
  /** Para editar: la visita y su hora local ya convertida. */
  visit?: { data: Visit; visitedAt: string };
  initialMenu?: MenuOption[];
}

export function VisitForm({ cafes, dimensions, moods, newVisit, visit, initialMenu = [] }: VisitFormProps) {
  const [draft, setDraft] = useState<VisitDraft>(() =>
    visit
      ? toDraft(visit.data, visit.visitedAt)
      : {
          id: newVisit?.id ?? "",
          cafeId: newVisit?.cafeId ?? "",
          visitedAt: newVisit?.visitedAt ?? "",
          companions: "",
          mood: "",
          weather: "",
          spentMxn: "",
          notes: "",
          ratings: {},
          tastings: [],
        },
  );
  const [menu, setMenu] = useState<MenuOption[]>(initialMenu);
  const loadedFor = useRef(visit?.data.cafeId ?? newVisit?.cafeId ?? "");
  const save = useActionFeedback<{ id: string }>();
  const [savedOffline, setSavedOffline] = useState(false);
  const errors = save.result && !save.result.ok ? (save.result.fieldErrors ?? {}) : {};

  const set = <K extends keyof VisitDraft>(key: K, value: VisitDraft[K]) => setDraft((d) => ({ ...d, [key]: value }));
  const setTasting = (index: number, patch: Partial<TastingDraft>) =>
    setDraft((d) => ({ ...d, tastings: d.tastings.map((t, i) => (i === index ? { ...t, ...patch } : t)) }));

  // Visita nueva: id y hora del celular. La página pudo venir guardada sin señal,
  // y reutilizar su id sobrescribiría otra visita.
  useEffect(() => {
    if (visit) return;
    const now = new Date();
    queueMicrotask(() => setDraft((d) => {
      let stale = true;
      try {
        stale = now.getTime() - fromLocalInputValue(d.visitedAt, APP_TIME_ZONE).getTime() > 15 * 60_000;
      } catch {
        // Fecha vacía o inválida: se reemplaza.
      }
      return { ...d, id: crypto.randomUUID(), visitedAt: stale ? toLocalInputValue(now, APP_TIME_ZONE) : d.visitedAt };
    }));
  }, [visit]);

  useEffect(() => {
    if (!draft.cafeId || loadedFor.current === draft.cafeId) return;
    loadedFor.current = draft.cafeId;
    let cancelled = false;
    loadMenuOptions(draft.cafeId)
      .then((r) => {
        if (!cancelled) setMenu(r.ok ? r.data : []);
      })
      .catch(() => {
        // Sin señal: se puede escribir lo que probaste a mano.
        if (!cancelled) setMenu([]);
      });
    return () => {
      cancelled = true;
    };
  }, [draft.cafeId]);

  async function saveOnDevice() {
    await idbOutbox.put({
      id: draft.id,
      payload: toPayload(draft),
      cafeName: cafes.find((c) => c.id === draft.cafeId)?.name ?? "Cafetería",
      queuedAt: new Date().toISOString(),
      lastError: null,
    });
    setSavedOffline(true);
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (!draft.cafeId) {
      save.run(async () => ({ ok: false, error: "Revisa los campos marcados.", fieldErrors: { cafeId: ["Elige la cafetería"] } }));
      return;
    }
    save.run(async () => {
      try {
        if (!navigator.onLine) throw new TypeError("offline");
        return await saveVisit(toPayload(draft), { redirectToVisit: true });
      } catch (error) {
        if (!isNetworkError(error)) throw error;
        try {
          await saveOnDevice();
          return { ok: true, data: { id: draft.id } };
        } catch {
          return { ok: false, error: "No hay señal y no se pudo guardar en el celular. Intenta de nuevo." };
        }
      }
    });
  }

  if (savedOffline) {
    return (
      <div className="flex flex-col gap-3">
        <p className="font-serif text-xl">📥 Guardada en tu celular</p>
        <p className="text-forest">No hay señal. La visita se subirá sola en cuanto vuelva la conexión.</p>
        <Link
          href="/diario"
          className="flex min-h-12 items-center justify-center rounded-2xl bg-forest font-semibold text-paper"
        >
          Ir a mi diario
        </Link>
        <Button
          variant="secondary"
          onClick={() => {
            const now = new Date();
            setDraft((d) => ({
              ...d,
              id: crypto.randomUUID(),
              visitedAt: toLocalInputValue(now, APP_TIME_ZONE),
              companions: "",
              mood: "",
              weather: "",
              spentMxn: "",
              notes: "",
              ratings: {},
              tastings: [],
            }));
            save.reset();
            setSavedOffline(false);
          }}
        >
          Registrar otra
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-5" noValidate>
      <Field label="Cafetería" htmlFor="cafeId" errors={errors.cafeId}>
        <Select id="cafeId" value={draft.cafeId} onChange={(e) => set("cafeId", e.target.value)} required>
          <option value="">Elige una cafetería…</option>
          {cafes.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </Select>
      </Field>

      <Field label="Cuándo" htmlFor="visitedAt" errors={errors.visitedAt}>
        <TextInput id="visitedAt" type="datetime-local" value={draft.visitedAt} onChange={(e) => set("visitedAt", e.target.value)} />
      </Field>

      <Field label="Con quién" htmlFor="companions" hint="Opcional" errors={errors.companions}>
        <TextInput
          id="companions"
          value={draft.companions}
          onChange={(e) => set("companions", e.target.value)}
          placeholder="Solo, con Ana…"
        />
      </Field>

      <ChipPicker label="¿Cómo te sentías?" options={moods} value={draft.mood} onChange={(v) => set("mood", v)} />
      <ChipPicker label="Clima" options={WEATHERS} value={draft.weather} onChange={(v) => set("weather", v)} />

      <section className="flex flex-col gap-3">
        <h3 className="font-serif text-xl">Lo que probaste</h3>
        {draft.tastings.length === 0 ? <p className="text-sm text-forest">Agrega cada bebida o postre que pediste.</p> : null}
        {draft.tastings.map((t, i) => (
          <TastingFields
            key={t.key}
            index={i}
            tasting={t}
            menu={menu}
            errors={errors}
            onChange={(patch) => setTasting(i, patch)}
            onRemove={() => set("tastings", draft.tastings.filter((_, j) => j !== i))}
          />
        ))}
        <Button variant="secondary" onClick={() => set("tastings", [...draft.tastings, newTasting()])}>
          + Agregar lo que probé
        </Button>
      </section>

      <section className="flex flex-col gap-1">
        <h3 className="font-serif text-xl">La visita en general</h3>
        <p className="text-sm text-forest">Cuenta para el promedio público de la cafetería, sin tu nombre. Lo demás de tu visita es privado.</p>
        {dimensions.map((d) => (
          <ScoreInput
            key={d.key}
            name={`rating-${d.key}`}
            label={d.label}
            value={draft.ratings[d.key] ?? null}
            onChange={(v) => set("ratings", { ...draft.ratings, [d.key]: v })}
          />
        ))}
      </section>

      <Field label="Gasto total (MXN)" htmlFor="spentMxn" hint="Opcional" errors={errors.spentMxn}>
        <TextInput
          id="spentMxn"
          inputMode="decimal"
          value={draft.spentMxn}
          onChange={(e) => set("spentMxn", e.target.value)}
          placeholder="0"
        />
      </Field>

      <Field label="Notas" htmlFor="notes" errors={errors.notes}>
        <TextArea
          id="notes"
          rows={4}
          value={draft.notes}
          onChange={(e) => set("notes", e.target.value)}
          placeholder="¿Qué te gustó? ¿Qué cambiarías?"
        />
      </Field>

      {save.result && !save.result.ok ? <StatusMessage ok={false}>{save.result.error}</StatusMessage> : null}
      <Button type="submit" disabled={save.pending}>
        {save.pending ? "Guardando…" : visit ? "Guardar cambios" : "Guardar visita"}
      </Button>
    </form>
  );
}

function TastingFields({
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
  onRemove: () => void;
}) {
  const prefix = `tastings.${index}`;
  const hasDetails = TASTING_SCALES.some((s) => tasting[s.key] !== null) || tasting.flavorNotes || tasting.notes;
  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-latte/70 bg-cream/40 p-3">
      <div className="flex items-start gap-2">
        <div className="flex flex-1 flex-col gap-2">
          {menu.length > 0 ? (
            <Select
              aria-label="Producto"
              value={tasting.menuItemId}
              onChange={(e) => onChange({ menuItemId: e.target.value })}
            >
              <option value="">Otro (escribir)</option>
              {menu.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </Select>
          ) : null}
          {tasting.menuItemId === "" ? (
            <TextInput
              aria-label="Qué probaste"
              value={tasting.freeName}
              onChange={(e) => onChange({ freeName: e.target.value })}
              placeholder="Latte de avena, croissant…"
            />
          ) : null}
        </div>
        <Button variant="ghost" aria-label="Quitar" onClick={onRemove}>
          ✕
        </Button>
      </div>
      {errors[`${prefix}.freeName`]?.map((e) => (
        <p key={e} className="text-sm text-red-700">
          {e}
        </p>
      ))}

      <ScoreInput name={`${prefix}.score`} label="Calificación" value={tasting.score} onChange={(v) => onChange({ score: v })} />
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
              className={`min-h-10 rounded-full border px-4 text-sm font-semibold ${
                tasting.wouldOrderAgain === v ? "border-forest bg-forest text-paper" : "border-latte bg-card text-forest"
              }`}
            >
              {v ? "Sí" : "No"}
            </button>
          ))}
        </span>
      </div>

      <details open={Boolean(hasDetails)}>
        <summary className="min-h-10 cursor-pointer py-2 font-semibold text-forest">Notas de cata (opcional)</summary>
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
