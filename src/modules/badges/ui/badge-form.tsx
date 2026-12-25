"use client";

import { useEffect, useState, type ChangeEvent, type ReactNode } from "react";
import { ColorPicker } from "@/modules/cafe-style";
import { createClient } from "@/shared/lib/supabase/client";
import type { ActionResult } from "@/shared/lib/errors";
import { CloseIcon } from "@/shared/ui/icons";
import { Button, Field, Select, StatusMessage, TextInput } from "@/shared/ui/form";
import { Segmented } from "@/shared/ui/segmented";
import { SheetFooter, useSheet } from "@/shared/ui/sheet";
import { useActionFeedback } from "@/shared/ui/use-action-feedback";
import { deleteBadge, saveBadge } from "../actions/badge-actions";
import { BadgeImageStorage } from "../data/badge-repository";
import {
  BADGE_COUNTS,
  BADGE_FRAMES,
  BADGE_LOCKS,
  badgeProgress,
  badgeRuleSchema,
  DEFAULT_LOOK,
  describeRule,
  hourLabel,
  type Badge,
  type BadgeCount,
  type BadgeLock,
  type BadgeLook,
  type BadgeRule,
} from "../domain/badges";
import type { DatedVisit } from "../domain/visits";
import { BadgeArt } from "./badge-art";
import { renderBadgeImage } from "./render-image";

export interface BadgeCafe {
  id: string;
  name: string;
}

type Filters = Omit<BadgeRule, "count" | "goal">;

/** Filtros que se prenden y apagan; el valor es con lo que empiezan. */
const FILTERS: { key: keyof Filters; label: string; initial: Filters }[] = [
  { key: "hours", label: "Horario", initial: { hours: { from: 0, to: 9 } } },
  { key: "weekdays", label: "Días", initial: { weekdays: [6, 0] } },
  { key: "tasting", label: "Probaste…", initial: { tasting: "" } },
  { key: "cafeIds", label: "Cafeterías", initial: { cafeIds: [] } },
  { key: "company", label: "Con alguien", initial: { company: true } },
  { key: "notes", label: "Con notas", initial: { notes: true } },
  { key: "photo", label: "Con foto", initial: { photo: true } },
];

const WEEK = [
  { day: 1, label: "Lun" },
  { day: 2, label: "Mar" },
  { day: 3, label: "Mié" },
  { day: 4, label: "Jue" },
  { day: 5, label: "Vie" },
  { day: 6, label: "Sáb" },
  { day: 0, label: "Dom" },
];

/** Lo que pasará con la ilustración al guardar. */
type ImageChange = { type: "keep" } | { type: "remove" } | { type: "replace"; blob: Blob; previewUrl: string };

/** Crear o editar una insignia: regla, fechas y apariencia, con vista previa. */
export function BadgeForm({ badge, cafes, visits, today }: { badge?: Badge; cafes: BadgeCafe[]; visits: DatedVisit[]; today: string }) {
  const [name, setName] = useState(badge?.name ?? "");
  const [hint, setHint] = useState(badge?.hint ?? "");
  const [count, setCount] = useState<BadgeCount>(badge?.rule.count ?? "visits");
  const [goal, setGoal] = useState(String(badge?.rule.goal ?? 3));
  const [filters, setFilters] = useState<Filters>(() => {
    if (!badge) return {};
    const { hours, weekdays, tasting, cafeIds, company, notes, photo } = badge.rule;
    return { hours, weekdays, tasting, cafeIds, company, notes, photo };
  });
  const [isTemporary, setTemporary] = useState(Boolean(badge?.startsOn));
  const [startsOn, setStartsOn] = useState(badge?.startsOn ?? today);
  const [endsOn, setEndsOn] = useState(badge?.endsOn ?? "");
  const [look, setLook] = useState<BadgeLook>(badge?.look ?? DEFAULT_LOOK);
  const [image, setImage] = useState<ImageChange>({ type: "keep" });
  const [imageError, setImageError] = useState<string | null>(null);
  const { pending, result, run, reset } = useActionFeedback();
  const sheet = useSheet();
  const failure = result && !result.ok ? result : null;
  const errors = failure?.fieldErrors ?? {};

  const previewUrl = image.type === "replace" ? image.previewUrl : null;
  const imageUrl = previewUrl ?? (image.type === "keep" ? (badge?.imageUrl ?? null) : null);
  // Libera la vista previa anterior al cambiarla o al cerrar.
  useEffect(() => () => void (previewUrl && URL.revokeObjectURL(previewUrl)), [previewUrl]);

  const rule = { count, goal: goal.trim() === "" ? undefined : Number(goal), ...filters };
  const dates = isTemporary ? { startsOn: startsOn || null, endsOn: endsOn || null } : { startsOn: null, endsOn: null };
  const validRule = badgeRuleSchema.safeParse(rule);
  const written = validRule.success ? describeRule(validRule.data) : null;
  const progress = validRule.success ? badgeProgress({ rule: validRule.data, ...dates }, visits) : null;

  const change = (changes: Partial<BadgeLook>) => setLook((l) => ({ ...l, ...changes }));
  const setFilter = (changes: Filters) => setFilters((f) => ({ ...f, ...changes }));
  const { hours, weekdays, tasting, cafeIds } = filters;

  async function onFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setImageError(null);
    try {
      const blob = await renderBadgeImage(file);
      setImage({ type: "replace", blob, previewUrl: URL.createObjectURL(blob) });
    } catch {
      setImageError("No se pudo abrir esa imagen. Prueba con un SVG o PNG.");
    }
  }

  /** Sube la ilustración nueva, guarda y borra la que ya no se usa. */
  async function save(isActive: boolean): Promise<ActionResult> {
    const storage = new BadgeImageStorage(createClient());
    const current = badge?.imagePath ?? null;
    let uploaded: string | null = null;
    try {
      if (image.type === "replace") uploaded = await storage.upload(image.blob);
      const imagePath = uploaded ?? (image.type === "keep" ? current : null);
      const saved = await saveBadge({ id: badge?.id, name, hint, rule, look, imagePath, ...dates, isActive });
      if (!saved.ok && uploaded) await storage.remove(uploaded);
      if (saved.ok && current && current !== imagePath) await storage.remove(current);
      return saved;
    } catch (error) {
      if (uploaded) await storage.remove(uploaded).catch(() => undefined);
      return { ok: false, error: error instanceof Error ? error.message : "No se pudo guardar la insignia." };
    }
  }

  async function remove(id: string): Promise<ActionResult> {
    const deleted = await deleteBadge(id);
    if (deleted.ok && badge?.imagePath) await new BadgeImageStorage(createClient()).remove(badge.imagePath).catch(() => undefined);
    return deleted;
  }

  return (
    // Al corregir algo, los errores del intento anterior se quitan.
    <div className="flex flex-col gap-4" onChange={() => result && reset()}>
      <div className="flex items-center gap-4 rounded-3xl bg-card p-4 shadow-soft">
        <BadgeArt look={look} imageUrl={imageUrl} earned className="size-20" />
        <div className="min-w-0 flex-1">
          <p className="font-serif text-xl font-semibold leading-tight">{name.trim() || "Sin nombre"}</p>
          <p className="text-sm text-forest">{hint.trim() || written || "Completa cómo se gana"}</p>
        </div>
        <div className="flex flex-col items-center gap-1 text-xs font-bold">
          <BadgeArt look={look} imageUrl={imageUrl} earned={false} className="size-12" />
          Sin ganar
        </div>
      </div>

      <Field label="Nombre" htmlFor="badge-name" errors={errors.name}>
        <TextInput id="badge-name" value={name} maxLength={40} placeholder="Matcha lover" onChange={(e) => setName(e.target.value)} />
      </Field>

      <Title>Cómo se gana</Title>
      <div className="grid grid-cols-[1fr_6rem] gap-3">
        <Field label="Se cuentan" htmlFor="badge-count">
          <Select id="badge-count" value={count} onChange={(e) => setCount(e.target.value as BadgeCount)}>
            {BADGE_COUNTS.map((c) => (
              <option key={c.key} value={c.key}>
                {c.label}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Meta" htmlFor="badge-goal" errors={errors["rule.goal"]}>
          <TextInput id="badge-goal" type="number" inputMode="numeric" min={1} max={500} value={goal} onChange={(e) => setGoal(e.target.value)} />
        </Field>
      </div>
      <fieldset>
        <legend className="mb-2 font-semibold">Solo cuentan las visitas con… (opcional)</legend>
        <div className="flex flex-wrap gap-2">
          {FILTERS.map((f) => {
            const on = filters[f.key] !== undefined;
            return (
              <Chip key={f.key} on={on} onClick={() => setFilter(on ? { [f.key]: undefined } : f.initial)}>
                {f.label}
              </Chip>
            );
          })}
        </div>
      </fieldset>
      {hours ? (
        <Field label="Horario" htmlFor="badge-from" errors={errors["rule.hours"]}>
          <div className="grid grid-cols-2 gap-3">
            <Select id="badge-from" aria-label="Desde las" value={hours.from} onChange={(e) => setFilter({ hours: { ...hours, from: Number(e.target.value) } })}>
              {Array.from({ length: 24 }, (_, h) => (
                <option key={h} value={h}>
                  Desde {hourLabel(h)}
                </option>
              ))}
            </Select>
            <Select aria-label="Antes de las" value={hours.to} onChange={(e) => setFilter({ hours: { ...hours, to: Number(e.target.value) } })}>
              {Array.from({ length: 24 }, (_, h) => (
                <option key={h + 1} value={h + 1}>
                  Hasta {hourLabel(h + 1)}
                </option>
              ))}
            </Select>
          </div>
        </Field>
      ) : null}
      {weekdays ? (
        <Field label="Días" errors={errors["rule.weekdays"]}>
          <div className="flex flex-wrap gap-2">
            {WEEK.map(({ day, label }) => {
              const on = weekdays.includes(day);
              return (
                <Chip key={day} on={on} onClick={() => setFilter({ weekdays: on ? weekdays.filter((d) => d !== day) : [...weekdays, day] })}>
                  {label}
                </Chip>
              );
            })}
          </div>
        </Field>
      ) : null}
      {tasting !== undefined ? (
        <Field
          label="Probaste algo que diga"
          htmlFor="badge-tasting"
          hint="Se busca en el nombre de lo que cada quien anotó, sin fijarse en acentos."
          errors={errors["rule.tasting"]}
        >
          <TextInput id="badge-tasting" value={tasting} maxLength={40} placeholder="matcha" onChange={(e) => setFilter({ tasting: e.target.value })} />
        </Field>
      ) : null}
      {cafeIds ? (
        <Field label="En cualquiera de estas cafeterías" htmlFor="badge-cafes" errors={errors["rule.cafeIds"]}>
          <Select id="badge-cafes" value="" onChange={(e) => setFilter({ cafeIds: [...cafeIds, e.target.value] })}>
            <option value="" disabled>
              Agregar cafetería
            </option>
            {cafes
              .filter((c) => !cafeIds.includes(c.id))
              .map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
          </Select>
          <div className="mt-1 flex flex-wrap gap-2">
            {cafeIds.map((id) => {
              const cafe = cafes.find((c) => c.id === id)?.name ?? "Cafetería borrada";
              return (
                <button
                  key={id}
                  type="button"
                  aria-label={`Quitar ${cafe}`}
                  onClick={() => setFilter({ cafeIds: cafeIds.filter((c) => c !== id) })}
                  className="inline-flex min-h-11 items-center gap-2 rounded-full bg-leaf px-4 text-sm font-extrabold"
                >
                  {cafe}
                  <CloseIcon size={14} />
                </button>
              );
            })}
          </div>
        </Field>
      ) : null}
      {validRule.success ? (
        <p role="status" className="rounded-2xl bg-leaf px-4 py-3 text-sm font-bold">
          Con tu diario: llevas {progress} de {validRule.data.goal}
        </p>
      ) : null}
      <Field label="Cómo se gana, en tus palabras" htmlFor="badge-hint" hint="Si lo dejas vacío, se escribe solo a partir de la regla." errors={errors.hint}>
        <TextInput id="badge-hint" value={hint} maxLength={100} placeholder={written ?? ""} onChange={(e) => setHint(e.target.value)} />
      </Field>

      <Title>Cuándo</Title>
      <Segmented
        label="¿Hasta cuándo se puede ganar?"
        options={[
          { value: "always", label: "Siempre" },
          { value: "temporary", label: "Temporal" },
        ]}
        value={isTemporary ? "temporary" : "always"}
        onChange={(v) => setTemporary(v === "temporary")}
      />
      {isTemporary ? (
        <>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Desde" htmlFor="badge-starts" errors={errors.startsOn}>
              <TextInput id="badge-starts" type="date" value={startsOn} onChange={(e) => setStartsOn(e.target.value)} />
            </Field>
            <Field label="Hasta" htmlFor="badge-ends" errors={errors.endsOn}>
              <TextInput id="badge-ends" type="date" value={endsOn} min={startsOn} onChange={(e) => setEndsOn(e.target.value)} />
            </Field>
          </div>
          <p className="-mt-2 text-sm text-forest">Solo cuentan las visitas de esos días. Antes nadie más la ve y al terminar queda solo para quien la ganó.</p>
        </>
      ) : null}

      <Title>Apariencia</Title>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
        <label className="inline-flex min-h-12 cursor-pointer items-center rounded-2xl border border-forest px-4 font-semibold text-forest has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-forest">
          {imageUrl ? "Cambiar ilustración" : "Subir ilustración"}
          <input type="file" accept="image/*" className="sr-only" onChange={onFile} />
        </label>
        {imageUrl ? (
          <Button variant="ghost" onClick={() => setImage(badge?.imagePath ? { type: "remove" } : { type: "keep" })}>
            Quitar
          </Button>
        ) : null}
      </div>
      <p className="-mt-2 text-sm text-forest">SVG o PNG cuadrado de 512 px, con fondo transparente.</p>
      {imageError ? <StatusMessage ok={false}>{imageError}</StatusMessage> : null}
      {imageUrl ? null : (
        <Field label="Emoji mientras no tenga ilustración" htmlFor="badge-emoji" errors={errors["look.emoji"]}>
          <TextInput id="badge-emoji" value={look.emoji} maxLength={16} className="max-w-24 text-center text-2xl" onChange={(e) => change({ emoji: e.target.value })} />
        </Field>
      )}
      <fieldset>
        <legend className="mb-2 font-semibold">Marco</legend>
        <div className="grid grid-cols-5 gap-1">
          {BADGE_FRAMES.map((f) => {
            const checked = look.frame === f.key;
            return (
              <label
                key={f.key}
                className={`flex cursor-pointer flex-col items-center gap-1 rounded-2xl py-2 text-center text-xs font-bold has-focus-visible:outline-2 has-focus-visible:outline-forest ${checked ? "bg-card ring-2 ring-forest" : ""}`}
              >
                <input type="radio" name="badge-frame" className="sr-only" checked={checked} onChange={() => change({ frame: f.key })} />
                <BadgeArt look={{ ...look, frame: f.key }} imageUrl={imageUrl} earned className="size-12" />
                {f.label}
              </label>
            );
          })}
        </div>
      </fieldset>
      <fieldset>
        <legend className="mb-2 font-semibold">Color</legend>
        <ColorPicker value={look.color} onChange={(color) => change({ color })} />
      </fieldset>
      <Segmented<BadgeLock> label="Antes de ganarla" options={BADGE_LOCKS} value={look.locked} onChange={(v) => v && change({ locked: v })} />
      {look.locked === "secret" ? <p className="-mt-2 text-sm text-forest">Sale como «Sorpresa»: ni su nombre ni cómo se gana.</p> : null}

      {badge ? (
        <div className="flex gap-2 border-t border-latte pt-4">
          <Button
            variant="secondary"
            className="flex-1"
            disabled={pending}
            onClick={() => run(() => save(!badge.isActive), () => sheet?.done(badge.isActive ? "Insignia retirada" : "Insignia de vuelta"))}
          >
            {badge.isActive ? "Retirar" : "Volver a activar"}
          </Button>
          <Button
            variant="danger"
            className="flex-1"
            disabled={pending}
            onClick={() => {
              if (window.confirm(`¿Borrar «${badge.name}»? No se puede deshacer.`)) run(() => remove(badge.id), () => sheet?.done("Insignia borrada"));
            }}
          >
            Borrar
          </Button>
        </div>
      ) : null}

      {/* La hoja es larga: el error se queda a la vista, justo arriba de los botones. */}
      {failure ? (
        <div className="sticky bottom-19 z-10 bg-paper">
          <StatusMessage ok={false}>{failure.error}</StatusMessage>
        </div>
      ) : null}
      <SheetFooter>
        <Button disabled={pending} onClick={() => run(() => save(badge?.isActive ?? true), () => sheet?.done("Insignia guardada"))}>
          {pending ? "Guardando..." : "Guardar"}
        </Button>
      </SheetFooter>
    </div>
  );
}

const Title = ({ children }: { children: ReactNode }) => <h3 className="mt-2 font-serif text-xl font-semibold">{children}</h3>;

const Chip = ({ on, onClick, children }: { on: boolean; onClick: () => void; children: ReactNode }) => (
  <button
    type="button"
    aria-pressed={on}
    onClick={onClick}
    className={`min-h-11 rounded-full border px-4 text-sm font-extrabold ${on ? "border-forest bg-forest text-paper" : "border-latte bg-card text-forest"}`}
  >
    {children}
  </button>
);
