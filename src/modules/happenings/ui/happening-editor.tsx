"use client";

import { useState } from "react";
import type { LocalMoment } from "@/modules/cafes/domain";
import { Button, Field, Select, StatusMessage, TextArea, TextInput } from "@/shared/ui/form";
import { useActionFeedback } from "@/shared/ui/use-action-feedback";
import { deleteHappening, saveHappening } from "../actions/happening-actions";
import type { AdminHappening } from "../data/happening-repository";
import { describeWhen, formatShortDate, happeningStatus } from "../domain/schedule";
import { HAPPENING_KIND_ICONS, HAPPENING_KIND_LABELS, HAPPENING_KINDS, type HappeningKind } from "../domain/schemas";

interface Draft {
  id?: string;
  kind: HappeningKind;
  title: string;
  description: string;
  startsOn: string;
  endsOn: string;
  weekdays: number[];
  startsAt: string;
  endsAt: string;
  priceMxn: string;
  link: string;
  isPublished: boolean;
}

const toDraft = (h: AdminHappening): Draft => ({
  id: h.id,
  kind: h.kind,
  title: h.title,
  description: h.description ?? "",
  startsOn: h.startsOn,
  endsOn: h.endsOn ?? "",
  weekdays: h.weekdays,
  startsAt: h.startsAt ?? "",
  endsAt: h.endsAt ?? "",
  priceMxn: h.priceMxn === null ? "" : String(h.priceMxn),
  link: h.link ?? "",
  isPublished: h.isPublished,
});

/** Valores iniciales según el tipo: un evento es de un día; promo y temporada, de varios. */
const emptyDraft = (kind: HappeningKind, today: string): Draft => ({
  kind,
  title: "",
  description: "",
  startsOn: today,
  endsOn: kind === "evento" ? today : "",
  weekdays: [],
  startsAt: "",
  endsAt: "",
  priceMxn: "",
  link: "",
  isPublished: true,
});

const KIND_HINTS: Record<HappeningKind, string> = {
  evento: "Música, catas, talleres, presentaciones…",
  promo: "2x1, descuentos, happy hour…",
  temporada: "Bebidas o postres por tiempo limitado",
};

// Lunes primero, como en el horario.
const WEEK = [
  [1, "L"],
  [2, "M"],
  [3, "Mi"],
  [4, "J"],
  [5, "V"],
  [6, "S"],
  [0, "D"],
] as const;

export function HappeningEditor({ cafeId, items, now }: { cafeId: string; items: AdminHappening[]; now: LocalMoment }) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [newKind, setNewKind] = useState<HappeningKind | null>(null);
  const withStatus = items.map((h) => ({ h, status: happeningStatus(h, now) }));
  const current = withStatus.filter((x) => x.status !== null);
  const past = withStatus.filter((x) => x.status === null);

  const row = ({ h, status }: (typeof withStatus)[number]) =>
    editingId === h.id ? (
      <li key={h.id}>
        <HappeningForm cafeId={cafeId} initial={toDraft(h)} onDone={() => setEditingId(null)} />
      </li>
    ) : (
      <li key={h.id}>
        <button
          type="button"
          onClick={() => setEditingId(h.id)}
          className="w-full rounded-xl border border-latte/70 bg-white/60 p-3 text-left"
        >
          <span className="block font-semibold">
            {HAPPENING_KIND_ICONS[h.kind]} {h.title}
            {!h.isPublished ? <span className="ml-2 text-sm font-normal text-coffee/70">(oculto)</span> : null}
          </span>
          <span className="block text-sm text-coffee">
            {status ? describeWhen(h, status, now) : `Terminó${h.endsOn ? ` el ${formatShortDate(h.endsOn)}` : ""}`}
          </span>
        </button>
      </li>
    );

  return (
    <div className="flex flex-col gap-3">
      {items.length === 0 ? <p className="text-coffee">Nada registrado todavía.</p> : null}
      {current.length > 0 ? <ul className="flex flex-col gap-2">{current.map(row)}</ul> : null}

      {newKind ? (
        <HappeningForm cafeId={cafeId} initial={emptyDraft(newKind, now.date)} onDone={() => setNewKind(null)} />
      ) : (
        <div className="grid grid-cols-3 gap-2">
          {HAPPENING_KINDS.map((k) => (
            <Button key={k} variant="secondary" className="px-2" onClick={() => setNewKind(k)}>
              + {HAPPENING_KIND_LABELS[k]}
            </Button>
          ))}
        </div>
      )}

      {past.length > 0 ? (
        <details>
          <summary className="cursor-pointer text-sm font-semibold text-coffee">Terminados ({past.length})</summary>
          <ul className="mt-2 flex flex-col gap-2">{past.map(row)}</ul>
        </details>
      ) : null}
    </div>
  );
}

function HappeningForm({ cafeId, initial, onDone }: { cafeId: string; initial: Draft; onDone: () => void }) {
  const [draft, setDraft] = useState<Draft>(initial);
  const save = useActionFeedback<{ id: string }>();
  const remove = useActionFeedback();
  const set = <K extends keyof Draft>(key: K, value: Draft[K]) => setDraft((d) => ({ ...d, [key]: value }));
  const errors = save.result && !save.result.ok ? (save.result.fieldErrors ?? {}) : {};
  const toggleDay = (d: number) =>
    set("weekdays", draft.weekdays.includes(d) ? draft.weekdays.filter((x) => x !== d) : [...draft.weekdays, d]);
  const oneDay = draft.endsOn !== "" && draft.endsOn === draft.startsOn;

  return (
    <div className="flex flex-col gap-3 rounded-xl border border-coffee/40 bg-white/80 p-3">
      <Field label="Tipo" htmlFor="hp-kind" hint={KIND_HINTS[draft.kind]}>
        <Select id="hp-kind" value={draft.kind} onChange={(e) => set("kind", e.target.value as HappeningKind)}>
          {HAPPENING_KINDS.map((k) => (
            <option key={k} value={k}>
              {HAPPENING_KIND_ICONS[k]} {HAPPENING_KIND_LABELS[k]}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Título" htmlFor="hp-title" errors={errors.title}>
        <TextInput
          id="hp-title"
          value={draft.title}
          placeholder={draft.kind === "promo" ? "2x1 en lattes" : draft.kind === "temporada" ? "Ponche de temporada" : "Noche de jazz"}
          onChange={(e) => set("title", e.target.value)}
        />
      </Field>
      <Field label="Descripción" htmlFor="hp-desc" errors={errors.description}>
        <TextArea id="hp-desc" rows={2} value={draft.description} onChange={(e) => set("description", e.target.value)} />
      </Field>

      <div className="grid grid-cols-2 gap-3">
        <Field label="Desde" htmlFor="hp-from" errors={errors.startsOn}>
          <TextInput id="hp-from" type="date" value={draft.startsOn} onChange={(e) => set("startsOn", e.target.value)} />
        </Field>
        <Field label="Hasta" htmlFor="hp-until" errors={errors.endsOn}>
          <TextInput id="hp-until" type="date" value={draft.endsOn} onChange={(e) => set("endsOn", e.target.value)} />
        </Field>
      </div>
      <p className="-mt-2 text-sm text-coffee/80">
        {oneDay ? "Es de un solo día." : draft.endsOn ? "" : "Sin fecha final: sigue hasta que lo quites."}
      </p>

      {!oneDay ? (
        <fieldset>
          <legend className="mb-1 font-semibold">Solo estos días</legend>
          <div className="flex gap-1" role="group" aria-label="Días de la semana">
            {WEEK.map(([d, label]) => (
              <button
                key={d}
                type="button"
                aria-pressed={draft.weekdays.includes(d)}
                onClick={() => toggleDay(d)}
                className={`min-h-10 flex-1 rounded-lg border text-sm font-semibold ${
                  draft.weekdays.includes(d) ? "border-coffee bg-coffee text-paper" : "border-latte bg-white text-coffee"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          <p className="mt-1 text-sm text-coffee/80">Sin marcar = todos los días.</p>
        </fieldset>
      ) : null}

      <div className="grid grid-cols-2 gap-3">
        <Field label="Hora de inicio" htmlFor="hp-start" errors={errors.startsAt}>
          <TextInput id="hp-start" type="time" value={draft.startsAt} onChange={(e) => set("startsAt", e.target.value)} />
        </Field>
        <Field label="Hora de fin" htmlFor="hp-end" errors={errors.endsAt}>
          <TextInput id="hp-end" type="time" value={draft.endsAt} onChange={(e) => set("endsAt", e.target.value)} />
        </Field>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Field label="Precio (MXN)" htmlFor="hp-price" errors={errors.priceMxn}>
          <TextInput
            id="hp-price"
            type="number"
            inputMode="decimal"
            min={0}
            value={draft.priceMxn}
            onChange={(e) => set("priceMxn", e.target.value)}
          />
        </Field>
        <Field label="Enlace" htmlFor="hp-link" errors={errors.link}>
          <TextInput id="hp-link" type="url" placeholder="https://" value={draft.link} onChange={(e) => set("link", e.target.value)} />
        </Field>
      </div>

      <label className="flex min-h-11 items-center gap-3">
        <input
          type="checkbox"
          className="size-5 accent-coffee"
          checked={draft.isPublished}
          onChange={(e) => set("isPublished", e.target.checked)}
        />
        Mostrar en el directorio
      </label>

      <div className="flex flex-wrap gap-2">
        <Button disabled={save.pending} onClick={() => save.run(() => saveHappening(cafeId, { ...draft, weekdays: oneDay ? [] : draft.weekdays }), onDone)}>
          {save.pending ? "Guardando..." : "Guardar"}
        </Button>
        <Button variant="secondary" onClick={onDone}>
          Cancelar
        </Button>
        {draft.id ? (
          <Button
            variant="danger"
            disabled={remove.pending}
            onClick={() => {
              const id = draft.id;
              if (id && window.confirm(`¿Borrar "${draft.title}"?`)) remove.run(() => deleteHappening(id), onDone);
            }}
          >
            Borrar
          </Button>
        ) : null}
      </div>
      {save.result && !save.result.ok ? <StatusMessage ok={false}>{save.result.error}</StatusMessage> : null}
      {remove.result && !remove.result.ok ? <StatusMessage ok={false}>{remove.result.error}</StatusMessage> : null}
    </div>
  );
}
