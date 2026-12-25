"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { APP_TIME_ZONE } from "@/shared/lib/config";
import { fromLocalInputValue, toLocalInputValue } from "@/shared/lib/datetime";
import { AppLink } from "@/shared/ui/app-link";
import { Beans } from "@/shared/ui/beans";
import { Button, Field, StatusMessage, TextArea, TextInput } from "@/shared/ui/form";
import { SheetFooter, useSheet } from "@/shared/ui/sheet";
import { useActionFeedback } from "@/shared/ui/use-action-feedback";
import { loadMenuOptions, saveVisit, type MenuOption } from "../actions/visit-actions";
import type { Mood, RatingDimension, Visit } from "../data/visit-repository";
import { visitInputSchema, WEATHERS } from "../domain/schemas";
import { idbOutbox } from "../offline/idb-outbox";
import { isNetworkError } from "../offline/outbox";
import { CafePicker, type CafeOption } from "./cafe-picker";
import { ChipPicker } from "./chip-picker";
import { ScoreInput } from "./score-input";
import { TastingFields } from "./tasting-fields";
import { newDraft, newTasting, toDraft, toPayload, withoutBlanks, type TastingDraft, type VisitDraft } from "./visit-draft";

export interface VisitFormProps {
  cafes: CafeOption[];
  /** Cafeterías que ya visitaste, de la más reciente a la más antigua. */
  recentCafeIds?: string[];
  /** Con quién has ido, para no volver a escribirlo. */
  recentCompanions?: string[];
  dimensions: RatingDimension[];
  moods: Mood[];
  /** Para una visita nueva: id generado de antemano y hora local actual. */
  newVisit?: { id: string; visitedAt: string; cafeId?: string };
  /** Para editar: la visita y su hora local ya convertida. */
  visit?: { data: Visit; visitedAt: string };
  initialMenu?: MenuOption[];
}

export function VisitForm({ cafes, dimensions, moods, newVisit, visit, initialMenu = [], recentCafeIds = [], recentCompanions = [] }: VisitFormProps) {
  const [draft, setDraft] = useState<VisitDraft>(() =>
    visit ? toDraft(visit.data, visit.visitedAt) : newDraft(newVisit?.id ?? "", newVisit?.visitedAt ?? "", newVisit?.cafeId),
  );
  const [step, setStep] = useState(newVisit?.cafeId ? 1 : 0);
  const topRef = useRef<HTMLHeadingElement>(null);
  const sheet = useSheet();
  const [menu, setMenu] = useState<MenuOption[]>(initialMenu);
  const loadedFor = useRef(visit?.data.cafeId ?? newVisit?.cafeId ?? "");
  const save = useActionFeedback<{ id: string }>();
  const [savedOffline, setSavedOffline] = useState(false);
  const errors = save.result && !save.result.ok ? (save.result.fieldErrors ?? {}) : {};

  // Al corregir algo, los avisos de error dejan de estorbar.
  const update = (change: (d: VisitDraft) => VisitDraft) => {
    if (save.result) save.reset();
    setDraft(change);
  };
  const set = <K extends keyof VisitDraft>(key: K, value: VisitDraft[K]) => update((d) => ({ ...d, [key]: value }));
  const setTasting = (index: number, patch: Partial<TastingDraft>) =>
    update((d) => ({ ...d, tastings: d.tastings.map((t, i) => (i === index ? { ...t, ...patch } : t)) }));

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

  function goTo(next: number) {
    setStep(next);
    // El paso nuevo empieza arriba y el lector de pantalla lee su título.
    requestAnimationFrame(() => {
      topRef.current?.focus({ preventScroll: true });
      topRef.current?.scrollIntoView({ block: "center" });
    });
  }

  async function saveOnDevice(toSave: VisitDraft) {
    await idbOutbox.put({
      id: toSave.id,
      payload: toPayload(toSave),
      cafeName: cafes.find((c) => c.id === toSave.cafeId)?.name ?? "Cafetería",
      queuedAt: new Date().toISOString(),
      lastError: null,
    });
    setSavedOffline(true);
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    const toSave = withoutBlanks(draft);
    // Se revisa aquí también: sin señal, un error no se vería hasta subirla.
    const checked = visitInputSchema.safeParse(toPayload(toSave));
    if (!checked.success) {
      const fieldErrors: Record<string, string[]> = {};
      for (const issue of checked.error.issues) (fieldErrors[issue.path.join(".")] ??= []).push(issue.message);
      save.run(async () => ({ ok: false, error: "Revisa los campos marcados.", fieldErrors }));
      // Los errores se numeran sin los renglones en blanco.
      setDraft(toSave);
      if (!visit) goTo(stepOf(Object.keys(fieldErrors)));
      return;
    }
    save.run(
      async () => {
        try {
          if (!navigator.onLine) throw new TypeError("offline");
          return await saveVisit(toPayload(toSave), { isNew: !visit });
        } catch (error) {
          if (!isNetworkError(error)) throw error;
          try {
            await saveOnDevice(toSave);
            return { ok: true, data: { id: toSave.id } };
          } catch {
            return { ok: false, error: "No hay señal y no se pudo guardar en el celular. Intenta de nuevo." };
          }
        }
      },
      () => {
        if (visit && navigator.onLine) sheet?.done("Visita guardada");
      },
    );
  }

  if (savedOffline) {
    return (
      <div className="flex flex-col gap-3 rounded-3xl bg-card p-5 shadow-soft">
        <p className="font-serif text-xl font-semibold">📥 Guardada en tu celular</p>
        <p className="text-forest">No hay señal. La visita se subirá sola en cuanto vuelva la conexión.</p>
        <AppLink href="/diario" className="flex min-h-12 items-center justify-center rounded-2xl bg-forest font-semibold text-paper">
          Ir a mi diario
        </AppLink>
        {visit ? null : (
          <Button
            variant="secondary"
            onClick={() => {
              setDraft(newDraft(crypto.randomUUID(), toLocalInputValue(new Date(), APP_TIME_ZONE)));
              setStep(0);
              save.reset();
              setSavedOffline(false);
            }}
          >
            Registrar otra
          </Button>
        )}
      </div>
    );
  }

  const cafeName = cafes.find((c) => c.id === draft.cafeId)?.name;

  const cafeStep = (
    <>
      <CafePicker
        cafes={cafes}
        recentIds={recentCafeIds}
        value={draft.cafeId}
        onPick={(id) => {
          // Lo elegido del menú de otra cafetería ya no aplica.
          if (id !== draft.cafeId) {
            setMenu([]);
            update((d) => ({ ...d, cafeId: id, tastings: d.tastings.map((t) => ({ ...t, menuItemId: "" })) }));
          }
          if (!visit) goTo(1);
        }}
      />
      {errors.cafeId ? <p className="text-sm text-red-700">Elige la cafetería.</p> : null}
    </>
  );

  const tastingsStep = (
    <>
      {draft.tastings.map((t, i) => (
        <TastingFields
          key={t.key}
          index={i}
          tasting={t}
          menu={menu}
          errors={errors}
          onChange={(patch) => setTasting(i, patch)}
          onRemove={visit || draft.tastings.length > 1 ? () => set("tastings", draft.tastings.filter((_, j) => j !== i)) : undefined}
        />
      ))}
      <Button variant="secondary" onClick={() => set("tastings", [...draft.tastings, newTasting()])}>
        {draft.tastings.length ? "+ Pedí algo más" : "+ Agregar lo que probé"}
      </Button>
    </>
  );

  const ratingsStep = (
    <>
      <ChipPicker label="¿Cómo te sentías?" options={moods} value={draft.mood} onChange={(v) => set("mood", v)} />
      <section className="flex flex-col gap-1 rounded-3xl bg-card p-4 shadow-soft">
        {dimensions.map((d) => (
          <ScoreInput
            key={d.key}
            name={`rating-${d.key}`}
            label={d.label}
            words
            value={draft.ratings[d.key] ?? null}
            onChange={(v) => set("ratings", { ...draft.ratings, [d.key]: v })}
          />
        ))}
      </section>
      <p className="text-sm text-forest">Los granos cuentan para el promedio público de la cafetería, sin tu nombre. Lo demás de tu visita es privado.</p>
    </>
  );

  const memoriesStep = (
    <>
      <Field label="Notas" htmlFor="notes" errors={errors.notes}>
        <TextArea
          id="notes"
          rows={4}
          value={draft.notes}
          onChange={(e) => set("notes", e.target.value)}
          placeholder="¿Qué quieres recordar de hoy?"
          className="font-hand text-2xl! leading-snug"
        />
      </Field>
      <div className="flex flex-col gap-2">
        <Field label="¿Con quién fuiste?" htmlFor="companions" errors={errors.companions}>
          <TextInput id="companions" value={draft.companions} onChange={(e) => set("companions", e.target.value)} placeholder="Ana y Luis" />
        </Field>
        {recentCompanions.length > 0 && !draft.companions ? (
          <div className="flex flex-wrap gap-2">
            {recentCompanions.map((c) => (
              <button key={c} type="button" onClick={() => set("companions", c)} className="min-h-11 rounded-full border border-latte bg-card px-4 text-sm font-bold text-forest">
                {c}
              </button>
            ))}
          </div>
        ) : null}
      </div>
      <ChipPicker label="Clima" options={WEATHERS} value={draft.weather} onChange={(v) => set("weather", v)} />
      <Field label="¿Cuánto gastaste? (MXN)" htmlFor="spentMxn" errors={errors.spentMxn}>
        <TextInput id="spentMxn" inputMode="decimal" value={draft.spentMxn} onChange={(e) => set("spentMxn", e.target.value)} placeholder="0" />
      </Field>
      <Field label="¿Cuándo fue?" htmlFor="visitedAt" errors={errors.visitedAt}>
        <TextInput id="visitedAt" type="datetime-local" value={draft.visitedAt} onChange={(e) => set("visitedAt", e.target.value)} />
      </Field>
    </>
  );

  const steps = [cafeStep, tastingsStep, ratingsStep, memoriesStep];
  const failed = save.result && !save.result.ok ? <StatusMessage ok={false}>{save.result.error}</StatusMessage> : null;

  // Al editar ya sabes qué cambiar: todo junto, sin pasos.
  if (visit) {
    return (
      <form onSubmit={onSubmit} className="flex flex-col gap-6" noValidate>
        {[1, 2, 3].map((i) => (
          <section key={i} className="flex flex-col gap-3">
            <h3 className="font-serif text-xl font-semibold">{STEP_TITLES[i]}</h3>
            {steps[i]}
          </section>
        ))}
        <details>
          <summary className="flex min-h-11 cursor-pointer items-center font-bold text-forest">Fue en otra cafetería ({cafeName ?? visit.data.cafeName})</summary>
          <div className="mt-2">{cafeStep}</div>
        </details>
        <SheetFooter>
          <Button type="submit" disabled={save.pending}>
            {save.pending ? "Guardando..." : "Guardar cambios"}
          </Button>
          {failed}
        </SheetFooter>
      </form>
    );
  }

  const last = step === steps.length - 1;
  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4" noValidate>
      <div className="flex items-center justify-between gap-3">
        <span className="text-sm font-bold text-forest">
          Paso {step + 1} de {steps.length}
        </span>
        <Beans score={step + 1} max={steps.length} size={18} label={`Paso ${step + 1} de ${steps.length}`} />
      </div>
      <div>
        <h2 ref={topRef} tabIndex={-1} className="font-serif text-2xl font-semibold leading-tight focus:outline-none">
          {STEP_TITLES[step]}
        </h2>
        {step > 0 && cafeName ? <p className="text-forest">En {cafeName}</p> : null}
      </div>
      {steps[step]}
      {failed}
      {step > 0 ? (
        <div className="flex flex-col gap-1">
          <div className="flex gap-2">
            <Button variant="secondary" className="flex-1" onClick={() => goTo(step - 1)}>
              Atrás
            </Button>
            {/* Con llave: si se reutilizara el mismo botón, el toque de "Siguiente" enviaría la visita. */}
            {last ? (
              <Button key="guardar" type="submit" variant="special" className="flex-[2]" disabled={save.pending}>
                {save.pending ? "Guardando..." : "Guardar visita"}
              </Button>
            ) : (
              <Button key="siguiente" className="flex-[2]" onClick={() => goTo(step + 1)}>
                Siguiente
              </Button>
            )}
          </div>
          {last ? null : (
            <Button type="submit" variant="ghost" disabled={save.pending}>
              {save.pending ? "Guardando..." : "Guardar así, sin lo demás"}
            </Button>
          )}
        </div>
      ) : null}
    </form>
  );
}

const STEP_TITLES = ["¿En dónde estás?", "¿Qué probaste?", "¿Cómo estuvo la visita?", "Para recordar"];

/** El primer paso que tiene algo que corregir. */
function stepOf(paths: string[]): number {
  if (paths.includes("cafeId")) return 0;
  if (paths.some((p) => p.startsWith("tastings"))) return 1;
  return paths.some((p) => p.startsWith("ratings") || p === "mood") ? 2 : 3;
}
