"use client";

import { useState, type ReactNode } from "react";
import { ATTRIBUTE_ICON_OPTIONS, AttributeIcon } from "@/modules/cafes";
import { ATTRIBUTE_GROUP_LABELS, attributeGroupLabel } from "@/modules/cafes/domain";
import type { ActionResult } from "@/shared/lib/errors";
import { Button, Field, Select, StatusMessage, TextInput } from "@/shared/ui/form";
import { Segmented } from "@/shared/ui/segmented";
import { SheetFooter, useSheet } from "@/shared/ui/sheet";
import { Switch } from "@/shared/ui/switch";
import { useActionFeedback } from "@/shared/ui/use-action-feedback";
import { deleteAttribute, deleteCategory, deleteDimension, saveAttribute, saveCategory, saveDimension } from "../actions/catalog-actions";
import type { AttributeEntry, CategoryEntry, DimensionEntry } from "../domain/catalogs";

type Errors = Record<string, string[]>;

/** Lo común a los tres editores: nombre, guardar, borrar y sus errores. */
function EntryForm({
  initialLabel = "",
  placeholder,
  save,
  remove,
  children,
}: {
  initialLabel?: string;
  placeholder: string;
  save: (label: string) => Promise<ActionResult>;
  /** Bloque para borrar; recibe cómo ejecutar el borrado. */
  remove?: (run: (action: () => Promise<ActionResult>) => void, pending: boolean) => ReactNode;
  children?: (errors: Errors) => ReactNode;
}) {
  const [label, setLabel] = useState(initialLabel);
  const { pending, result, run } = useActionFeedback();
  const sheet = useSheet();
  const failure = result && !result.ok ? result : null;
  const errors = failure?.fieldErrors ?? {};

  return (
    <>
      <Field label="Nombre" htmlFor="catalog-label" errors={errors.label}>
        <TextInput id="catalog-label" value={label} maxLength={60} placeholder={placeholder} onChange={(e) => setLabel(e.target.value)} />
      </Field>
      {children?.(errors)}
      {remove?.((action) => run(action, () => sheet?.done("Borrado")), pending)}
      {failure ? <StatusMessage ok={false}>{failure.error}</StatusMessage> : null}
      <SheetFooter>
        <Button disabled={pending} onClick={() => run(() => save(label), () => sheet?.done("Guardado"))}>
          {pending ? "Guardando..." : "Guardar"}
        </Button>
      </SheetFooter>
    </>
  );
}

const NEW_GROUP = "__nuevo__";

const TYPE_HINTS: Record<AttributeEntry["type"], string> = {
  boolean: "Se marca o no se marca.",
  enum: "Se elige una de varias opciones.",
  number: "Se escribe un número.",
  text: "Se escribe un texto.",
};

export function AttributeForm({ entry, all }: { entry?: AttributeEntry; all: AttributeEntry[] }) {
  const groups = [...new Set([...all.map((a) => a.group), ...Object.keys(ATTRIBUTE_GROUP_LABELS)])];
  const [group, setGroup] = useState(entry?.group ?? groups[0]);
  const [newGroup, setNewGroup] = useState("");
  const [type, setType] = useState<AttributeEntry["type"]>(entry?.type ?? "boolean");
  const [options, setOptions] = useState(entry?.options.join(", ") ?? "");
  const [icon, setIcon] = useState(entry?.icon ?? null);
  const [isVisible, setVisible] = useState(entry?.isVisible ?? true);

  return (
    <EntryForm
      initialLabel={entry?.label}
      placeholder="Música en vivo"
      save={(label) =>
        saveAttribute({
          key: entry?.key,
          label,
          group: group === NEW_GROUP ? newGroup : group,
          type,
          options: type === "enum" ? options.split(",").map((o) => o.trim()).filter(Boolean) : [],
          icon,
          isVisible,
        })
      }
      remove={
        entry
          ? (run, pending) => (
              <Button
                variant="danger"
                disabled={pending}
                onClick={() => {
                  const warning =
                    entry.uses > 0 ? ` Se quitará de ${entry.uses} ${entry.uses === 1 ? "cafetería" : "cafeterías"} y no se puede deshacer.` : "";
                  if (window.confirm(`¿Borrar «${entry.label}»?${warning}`)) run(() => deleteAttribute(entry.key));
                }}
              >
                Borrar característica
              </Button>
            )
          : undefined
      }
    >
      {(errors) => (
        <>
          <Field label="Grupo" htmlFor="catalog-group" errors={errors.group}>
            <Select id="catalog-group" value={group} onChange={(e) => setGroup(e.target.value)}>
              {groups.map((g) => (
                <option key={g} value={g}>
                  {attributeGroupLabel(g)}
                </option>
              ))}
              <option value={NEW_GROUP}>Otro grupo...</option>
            </Select>
            {group === NEW_GROUP ? (
              <TextInput
                aria-label="Nombre del grupo nuevo"
                className="mt-2"
                maxLength={40}
                placeholder="Nombre del grupo nuevo"
                value={newGroup}
                onChange={(e) => setNewGroup(e.target.value)}
              />
            ) : null}
          </Field>
          {entry ? (
            <p className="text-sm text-forest">{TYPE_HINTS[entry.type]} El tipo no se puede cambiar.</p>
          ) : (
            <Segmented
              label="Cómo se responde"
              options={[
                { value: "boolean", label: "Sí o no" },
                { value: "enum", label: "Con opciones" },
              ]}
              value={type === "enum" ? "enum" : "boolean"}
              onChange={(v) => v && setType(v)}
            />
          )}
          {type === "enum" ? (
            <Field label="Opciones" htmlFor="catalog-options" hint="Separadas por comas, en el orden en que quieres verlas." errors={optionErrors(errors)}>
              <TextInput id="catalog-options" placeholder="tranquilo, moderado, animado" value={options} onChange={(e) => setOptions(e.target.value)} />
            </Field>
          ) : null}
          <IconPicker value={icon} onChange={setIcon} />
          <div className="flex items-center justify-between gap-3">
            <span>
              <span className="block font-semibold">Mostrar en el directorio</span>
              <span className="text-sm text-forest">Si lo apagas, solo la ves tú al editar.</span>
            </span>
            <Switch checked={isVisible} onChange={setVisible} label="Mostrar en el directorio" hideLabel />
          </div>
        </>
      )}
    </EntryForm>
  );
}

/** El error puede ser de la lista completa ("options") o de una opción ("options.2"). */
const optionErrors = (errors: Errors) => [...new Set(Object.entries(errors).flatMap(([field, list]) => (field.startsWith("options") ? list : [])))];

function IconPicker({ value, onChange }: { value: string | null; onChange: (icon: string | null) => void }) {
  const choices: { value: string | null; label: string }[] = [{ value: null, label: "Sin ícono" }, ...ATTRIBUTE_ICON_OPTIONS];
  return (
    <fieldset>
      <legend className="mb-1.5 font-semibold">Ícono</legend>
      <div className="flex flex-wrap gap-2">
        {choices.map((c) => (
          <button
            key={c.value ?? "none"}
            type="button"
            aria-label={c.label}
            aria-pressed={value === c.value}
            onClick={() => onChange(c.value)}
            className={`flex h-11 min-w-11 items-center justify-center rounded-2xl border-[1.5px] ${
              value === c.value ? "border-forest bg-forest text-paper" : "border-latte bg-card text-ink"
            }`}
          >
            {c.value ? <AttributeIcon icon={c.value} /> : <span className="px-3 text-sm font-bold">Ninguno</span>}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

const IS_GROUP = "";

export function CategoryForm({ entry, all }: { entry?: CategoryEntry; all: CategoryEntry[] }) {
  const roots = all.filter((c) => c.parentKey === null);
  const isRoot = entry?.parentKey === null;
  const [parent, setParent] = useState(entry ? (entry.parentKey ?? IS_GROUP) : (roots[0]?.key ?? IS_GROUP));
  const [moveTo, setMoveTo] = useState("");
  const hasChildren = entry ? all.some((c) => c.parentKey === entry.key) : false;
  const destinations = all.filter((c) => c.parentKey !== null && c.key !== entry?.key);

  return (
    <EntryForm
      initialLabel={entry?.label}
      placeholder="Frappés"
      save={(label) => saveCategory({ key: entry?.key, label, parentKey: parent || null })}
      remove={
        entry
          ? (run, pending) =>
              hasChildren ? (
                <p className="text-sm text-forest">Para borrar este grupo, primero pasa sus categorías a otro o bórralas.</p>
              ) : (
                <div className="flex flex-col gap-2">
                  {entry.uses > 0 ? (
                    <Field
                      label="Para borrarla, pasa sus productos a"
                      htmlFor="catalog-move"
                      hint={`Tiene ${entry.uses} ${entry.uses === 1 ? "producto" : "productos"}; no se pierden.`}
                    >
                      <Select id="catalog-move" value={moveTo} onChange={(e) => setMoveTo(e.target.value)}>
                        <option value="">Elige una categoría</option>
                        {destinations.map((c) => (
                          <option key={c.key} value={c.key}>
                            {c.label}
                          </option>
                        ))}
                      </Select>
                    </Field>
                  ) : null}
                  <Button
                    variant="danger"
                    disabled={pending || (entry.uses > 0 && !moveTo)}
                    onClick={() => {
                      if (window.confirm(`¿Borrar «${entry.label}»?`)) run(() => deleteCategory({ key: entry.key, moveTo: moveTo || null }));
                    }}
                  >
                    {isRoot ? "Borrar grupo" : "Borrar categoría"}
                  </Button>
                </div>
              )
          : undefined
      }
    >
      {(errors) =>
        isRoot ? null : (
          <Field label="Grupo" htmlFor="catalog-parent" errors={errors.parentKey}>
            <Select id="catalog-parent" value={parent} onChange={(e) => setParent(e.target.value)}>
              {roots.map((r) => (
                <option key={r.key} value={r.key}>
                  {r.label}
                </option>
              ))}
              {entry ? null : <option value={IS_GROUP}>Ninguno: es un grupo nuevo</option>}
            </Select>
          </Field>
        )
      }
    </EntryForm>
  );
}

export function DimensionForm({ entry }: { entry?: DimensionEntry }) {
  return (
    <EntryForm
      initialLabel={entry?.label}
      placeholder="Música"
      save={(label) => saveDimension({ key: entry?.key, label })}
      remove={
        entry
          ? (run, pending) =>
              entry.uses > 0 ? (
                <p className="text-sm text-forest">Ya lo calificaste en tus visitas, así que no se puede borrar. Sí puedes cambiarle el nombre.</p>
              ) : (
                <Button
                  variant="danger"
                  disabled={pending}
                  onClick={() => {
                    if (window.confirm(`¿Borrar «${entry.label}»?`)) run(() => deleteDimension(entry.key));
                  }}
                >
                  Borrar aspecto
                </Button>
              )
          : undefined
      }
    />
  );
}
