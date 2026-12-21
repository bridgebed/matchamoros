"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { DAY_NAME, DAY_SHORT, describeDays, WEEK_ORDER, type LocalMoment, type Weekday } from "@/modules/cafes/domain";
import { Button, Field, StatusMessage, TextArea, TextInput } from "@/shared/ui/form";
import { EyeIcon } from "@/shared/ui/icons";
import { Segmented } from "@/shared/ui/segmented";
import { SheetFooter } from "@/shared/ui/sheet";
import { Switch } from "@/shared/ui/switch";
import { useActionFeedback } from "@/shared/ui/use-action-feedback";
import { deleteHappening, saveHappening } from "../actions/happening-actions";
import { draftErrors, draftToInput, draftToPreview, emptyDraft, quickRanges, type HappeningDraft, type WhenMode } from "../domain/draft";
import { happeningPhase, type HappeningPhase } from "../domain/schedule";
import { HAPPENING_KINDS, type HappeningKind } from "../domain/schemas";
import { HappeningTicket } from "./happening-ticket";
import { KIND_STYLE } from "./kind-style";

const KIND_COPY: Record<HappeningKind, { label: string; hint: string; placeholder: string; create: string; edit: string; save: string }> = {
  evento: { label: "Evento", hint: "Música, catas", placeholder: "Noche de jazz", create: "Nuevo evento", edit: "Editar evento", save: "Guardar evento" },
  promo: { label: "Promo", hint: "2x1, descuentos", placeholder: "2x1 en lattes", create: "Nueva promo", edit: "Editar promo", save: "Guardar promo" },
  temporada: { label: "Temporada", hint: "Por tiempo limitado", placeholder: "Ponche de la casa", create: "Nuevo de temporada", edit: "Editar temporada", save: "Guardar" },
};

const WHEN_OPTIONS: readonly { value: WhenMode; label: string }[] = [
  { value: "day", label: "Un día" },
  { value: "range", label: "Varios días" },
  { value: "always", label: "Siempre" },
];

/** Campos en el orden en que aparecen, para llevar al primero con error (puede estar fuera de la vista). */
const FIELD_IDS = {
  title: "hp-title",
  description: "hp-desc",
  startsOn: "hp-from",
  endsOn: "hp-until",
  startsAt: "hp-start",
  endsAt: "hp-end",
  priceMxn: "hp-price",
  link: "hp-link",
};

function focusFirstError(errors: Record<string, string[]>) {
  const first = Object.entries(FIELD_IDS).find(([field]) => errors[field]);
  const input = first && document.getElementById(first[1]);
  input?.focus({ preventScroll: true });
  input?.scrollIntoView({ block: "center" });
}

export function HappeningForm({
  cafeId,
  initial,
  now,
  onCancel,
  onDone,
}: {
  cafeId: string;
  initial: HappeningDraft;
  now: LocalMoment;
  onCancel: () => void;
  /** `phase`: en qué pestaña quedó lo guardado (nada si se borró). */
  onDone: (message: string, phase?: HappeningPhase) => void;
}) {
  const [draft, setDraft] = useState(initial);
  const [showDetails, setShowDetails] = useState(initial.description !== "");
  const [attempted, setAttempted] = useState(false);
  const save = useActionFeedback<{ id: string }>();
  const top = useRef<HTMLHeadingElement>(null);

  // La lista podía estar a media altura; el formulario empieza desde arriba.
  useEffect(() => {
    top.current?.focus({ preventScroll: true });
    top.current?.closest("dialog")?.scrollTo(0, 0);
  }, []);

  useEffect(() => {
    if (save.result && !save.result.ok) focusFirstError(save.result.fieldErrors ?? {});
  }, [save.result]);

  const change = (changes: Partial<HappeningDraft>) => setDraft((d) => ({ ...d, ...changes }));
  // Tras el primer intento se revisan en vivo: al corregir un campo, su aviso se va.
  const localErrors = attempted ? draftErrors(draft) : {};
  const serverErrors = save.result && !save.result.ok ? (save.result.fieldErrors ?? {}) : {};
  const errors: Record<string, string[] | undefined> = { ...serverErrors, ...localErrors };
  const copy = KIND_COPY[draft.kind];
  const preview = draftToPreview(draft, now.date);

  // En algo nuevo, cambiar el tipo también cambia el "¿Cuándo?" típico; lo ya escrito se queda.
  const pickKind = (kind: HappeningKind) => {
    if (draft.id || kind === draft.kind) return change({ kind });
    const { mode, startsOn, endsOn, weekdays, allDay, startsAt, endsAt } = emptyDraft(kind, now.date);
    change({ kind, mode, startsOn, endsOn, weekdays, allDay, startsAt, endsAt });
  };

  const submit = () => {
    setAttempted(true);
    const found = draftErrors(draft);
    if (Object.keys(found).length > 0) return focusFirstError(found);
    save.run(
      () => saveHappening(cafeId, draftToInput(draft)),
      () => onDone("Guardado.", happeningPhase(preview, now)),
    );
  };

  return (
    <div className="flex flex-col gap-5">
      <h3 ref={top} tabIndex={-1} className="font-serif text-xl font-semibold outline-none">
        {draft.id ? copy.edit : copy.create}
      </h3>

      <section aria-label="Vista previa" className="flex flex-col gap-2 rounded-3xl bg-leaf p-3">
        <p className="flex items-center gap-1.5 text-sm font-extrabold">
          <EyeIcon size={16} />
          Así se verá en la ficha
        </p>
        <HappeningTicket happening={preview} now={now} muted={!draft.isPublished} />
      </section>

      <fieldset>
        <Legend>¿Qué es?</Legend>
        <div className="flex gap-2">
          {HAPPENING_KINDS.map((kind) => {
            const { Icon, fill, ink, border } = KIND_STYLE[kind];
            const checked = draft.kind === kind;
            return (
              <label
                key={kind}
                className={`flex min-h-24 flex-1 cursor-pointer flex-col items-center justify-center gap-1 rounded-[1.25rem] border-2 p-2 text-center text-sm font-extrabold has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-forest ${
                  checked ? `${border} ${fill}` : "border-latte bg-card"
                }`}
              >
                <input type="radio" name="hp-kind" className="sr-only" checked={checked} onChange={() => pickKind(kind)} />
                <Icon size={26} className={ink} />
                {KIND_COPY[kind].label}
                <span className="text-xs font-semibold leading-tight">{KIND_COPY[kind].hint}</span>
              </label>
            );
          })}
        </div>
      </fieldset>

      <div className="flex flex-col gap-2">
        <Field label="Título" htmlFor="hp-title" errors={errors.title}>
          <TextInput id="hp-title" maxLength={120} value={draft.title} placeholder={copy.placeholder} onChange={(e) => change({ title: e.target.value })} />
        </Field>
        {showDetails ? (
          <Field label="Detalles" htmlFor="hp-desc" errors={errors.description}>
            <TextArea
              id="hp-desc"
              maxLength={1000}
              placeholder="Condiciones, quién toca, qué incluye…"
              value={draft.description}
              onChange={(e) => change({ description: e.target.value })}
            />
          </Field>
        ) : (
          <button type="button" onClick={() => setShowDetails(true)} className="min-h-11 self-start text-sm font-extrabold text-forest underline">
            + Agregar detalles (opcional)
          </button>
        )}
      </div>

      <WhenFields draft={draft} today={now.date} errors={errors} onChange={change} />
      <TimeFields draft={draft} errors={errors} onChange={change} />

      <div className="grid grid-cols-2 items-start gap-3">
        <Field label="Precio" htmlFor="hp-price" errors={errors.priceMxn}>
          <span className="relative">
            <span aria-hidden className="absolute inset-y-0 left-4 flex items-center font-extrabold text-forest">
              $
            </span>
            <TextInput
              id="hp-price"
              type="number"
              inputMode="decimal"
              min={0}
              placeholder="opcional"
              className="pl-8"
              value={draft.priceMxn}
              onChange={(e) => change({ priceMxn: e.target.value })}
            />
          </span>
        </Field>
        <Field label="Enlace" htmlFor="hp-link" errors={errors.link}>
          <TextInput
            id="hp-link"
            type="url"
            inputMode="url"
            autoCapitalize="none"
            placeholder="post o sitio"
            value={draft.link}
            onChange={(e) => change({ link: e.target.value })}
          />
        </Field>
      </div>

      <SwitchRow label="Mostrar en el directorio" checked={draft.isPublished} onChange={(isPublished) => change({ isPublished })} />

      {draft.id ? <DeleteHappening id={draft.id} title={initial.title} onDeleted={() => onDone("Borrado.")} /> : null}

      {Object.keys(localErrors).length > 0 ? (
        <StatusMessage ok={false}>Revisa los campos marcados.</StatusMessage>
      ) : save.result && !save.result.ok ? (
        <StatusMessage ok={false}>{save.result.error}</StatusMessage>
      ) : null}

      <SheetFooter onCancel={onCancel}>
        <Button disabled={save.pending} onClick={submit}>
          {save.pending ? "Guardando..." : copy.save}
        </Button>
      </SheetFooter>
    </div>
  );
}

interface FieldsProps {
  draft: HappeningDraft;
  errors: Record<string, string[] | undefined>;
  onChange: (changes: Partial<HappeningDraft>) => void;
}

function WhenFields({ draft, errors, onChange, today }: FieldsProps & { today: string }) {
  const days = draft.weekdays as Weekday[];
  const toggleDay = (d: Weekday) => onChange({ weekdays: days.includes(d) ? days.filter((x) => x !== d) : [...days, d] });

  return (
    <div className="flex flex-col gap-3">
      <Segmented label="¿Cuándo?" size="sm" options={WHEN_OPTIONS} value={draft.mode} onChange={(mode) => mode && onChange({ mode })} />

      {draft.mode === "range" ? (
        <div className="flex flex-wrap gap-2">
          {quickRanges(today).map((r) => {
            const active = draft.startsOn === r.startsOn && draft.endsOn === r.endsOn;
            return (
              <button
                key={r.label}
                type="button"
                aria-pressed={active}
                onClick={() => onChange({ startsOn: r.startsOn, endsOn: r.endsOn })}
                className={`min-h-11 rounded-full border-[1.5px] border-forest px-3.5 text-sm font-extrabold ${active ? "bg-forest text-paper" : "text-forest"}`}
              >
                {r.label}
              </button>
            );
          })}
        </div>
      ) : null}

      <div className="grid grid-cols-2 items-start gap-3">
        <Field label={draft.mode === "day" ? "Fecha" : "Desde"} htmlFor="hp-from" errors={errors.startsOn}>
          <TextInput id="hp-from" type="date" className="px-3" value={draft.startsOn} onChange={(e) => onChange({ startsOn: e.target.value })} />
        </Field>
        {draft.mode === "range" ? (
          <Field label="Hasta" htmlFor="hp-until" errors={errors.endsOn}>
            <TextInput
              id="hp-until"
              type="date"
              className="px-3"
              min={draft.startsOn || undefined}
              value={draft.endsOn}
              onChange={(e) => onChange({ endsOn: e.target.value })}
            />
          </Field>
        ) : null}
      </div>
      {draft.mode === "always" ? <p className="-mt-1 text-sm text-forest">Sin fecha final: sigue hasta que la ocultes o la borres.</p> : null}

      {draft.mode !== "day" ? (
        <fieldset>
          <Legend>¿Qué días?</Legend>
          <div className="flex gap-1">
            {WEEK_ORDER.map((d) => {
              const on = days.includes(d);
              return (
                <button
                  key={d}
                  type="button"
                  aria-pressed={on}
                  aria-label={DAY_NAME[d]}
                  onClick={() => toggleDay(d)}
                  className={`min-h-11 flex-1 rounded-xl border-[1.5px] text-sm font-extrabold ${
                    on ? "border-forest bg-forest text-paper" : "border-dashed border-latte text-forest"
                  }`}
                >
                  {DAY_SHORT[d]}
                </button>
              );
            })}
          </div>
          <p className="mt-1.5 text-sm text-forest">{days.length === 0 ? "Todos los días. Toca los que apliquen si son solo algunos." : describeDays(days)}</p>
        </fieldset>
      ) : null}
    </div>
  );
}

function TimeFields({ draft, errors, onChange }: FieldsProps) {
  return (
    <fieldset className="flex flex-col gap-2">
      <Legend>¿A qué hora?</Legend>
      <SwitchRow label="Todo el día" checked={draft.allDay} onChange={(allDay) => onChange({ allDay })} />
      {!draft.allDay ? (
        <>
          <div className="grid grid-cols-2 items-start gap-3">
            <Field label="Empieza" htmlFor="hp-start" errors={errors.startsAt}>
              <TextInput id="hp-start" type="time" className="px-3" value={draft.startsAt} onChange={(e) => onChange({ startsAt: e.target.value })} />
            </Field>
            <Field label="Termina" htmlFor="hp-end" errors={errors.endsAt}>
              <TextInput id="hp-end" type="time" className="px-3" value={draft.endsAt} onChange={(e) => onChange({ endsAt: e.target.value })} />
            </Field>
          </div>
          <p className="text-sm text-forest">Si termina después de medianoche o no sabes a qué hora, deja vacía la hora final.</p>
        </>
      ) : null}
    </fieldset>
  );
}

const Legend = ({ children }: { children: ReactNode }) => <legend className="mb-2 font-semibold text-ink">{children}</legend>;

function SwitchRow({ label, checked, onChange }: { label: string; checked: boolean; onChange: (checked: boolean) => void }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span aria-hidden className="font-semibold">
        {label}
      </span>
      <Switch hideLabel label={label} checked={checked} onChange={onChange} />
    </div>
  );
}

/** Borrar en dos toques, sin la ventana del navegador. */
function DeleteHappening({ id, title, onDeleted }: { id: string; title: string; onDeleted: () => void }) {
  const [asking, setAsking] = useState(false);
  const remove = useActionFeedback();
  const confirm = useRef<HTMLDivElement>(null);

  // La pregunta es más alta que el botón: que no quede tapada por el pie.
  useEffect(() => {
    if (asking) confirm.current?.scrollIntoView({ block: "center" });
  }, [asking]);

  if (!asking) {
    return (
      <button type="button" onClick={() => setAsking(true)} className="min-h-11 self-start text-sm font-extrabold text-red-700 underline">
        Borrar
      </button>
    );
  }
  return (
    <div ref={confirm} role="group" aria-label="Confirmar borrado" className="flex flex-col gap-3 rounded-3xl bg-promo p-4 text-clay-ink">
      <p className="font-semibold">¿Borrar “{title}”? No se puede deshacer.</p>
      <div className="flex gap-2">
        <Button variant="secondary" className="flex-1" onClick={() => setAsking(false)}>
          No, dejarla
        </Button>
        <Button variant="danger" className="flex-1" disabled={remove.pending} onClick={() => remove.run(() => deleteHappening(id), onDeleted)}>
          {remove.pending ? "Borrando..." : "Sí, borrar"}
        </Button>
      </div>
      {remove.result && !remove.result.ok ? <StatusMessage ok={false}>{remove.result.error}</StatusMessage> : null}
    </div>
  );
}
