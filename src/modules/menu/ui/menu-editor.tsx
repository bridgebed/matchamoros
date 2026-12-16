"use client";

import { useState } from "react";
import { groupBy } from "@/shared/lib/collections";
import { Button, Field, Select, StatusMessage, TextInput } from "@/shared/ui/form";
import { useActionFeedback } from "@/shared/ui/use-action-feedback";
import { deleteMenuItem, saveMenuItem } from "../actions/menu-actions";
import type { MenuCategory, MenuItem } from "../data/menu-repository";

interface Draft {
  id?: string;
  categoryKey: string;
  name: string;
  description: string;
  tags: string;
  isAvailable: boolean;
  availableFrom: string;
  availableUntil: string;
  prices: { sizeLabel: string; priceMxn: string }[];
}

const toDraft = (item: MenuItem): Draft => ({
  id: item.id,
  categoryKey: item.categoryKey,
  name: item.name,
  description: item.description ?? "",
  tags: item.tags.join(", "),
  isAvailable: item.isAvailable,
  availableFrom: item.availableFrom ?? "",
  availableUntil: item.availableUntil ?? "",
  prices: item.prices.map((p) => ({ sizeLabel: p.sizeLabel, priceMxn: String(p.priceMxn) })),
});

const emptyDraft = (categoryKey: string): Draft => ({
  categoryKey,
  name: "",
  description: "",
  tags: "",
  isAvailable: true,
  availableFrom: "",
  availableUntil: "",
  prices: [{ sizeLabel: "Único", priceMxn: "" }],
});

const formatMxn = (n: number) =>
  new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN", maximumFractionDigits: 0 }).format(n);

export function MenuEditor({
  cafeId,
  categories,
  items,
}: {
  cafeId: string;
  categories: MenuCategory[];
  items: MenuItem[];
}) {
  const selectable = categories.filter((c) => c.parentKey !== null);
  const labelOf = new Map(categories.map((c) => [c.key, c.label]));
  const [editingId, setEditingId] = useState<string | "new" | null>(null);

  return (
    <div className="flex flex-col gap-3">
      {items.length === 0 ? <p className="text-coffee">Todavía no hay productos.</p> : null}
      {groupBy(items, (i) => i.categoryKey).map(([key, group]) => (
        <section key={key}>
          <h4 className="mb-1 font-serif text-lg">{labelOf.get(key) ?? key}</h4>
          <ul className="flex flex-col gap-2">
            {group.map((item) =>
              editingId === item.id ? (
                <li key={item.id}>
                  <MenuItemForm cafeId={cafeId} categories={selectable} initial={toDraft(item)} onDone={() => setEditingId(null)} />
                </li>
              ) : (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => setEditingId(item.id)}
                    className="flex w-full items-start justify-between gap-3 rounded-xl border border-latte/70 bg-white/60 p-3 text-left"
                  >
                    <span>
                      <span className="font-semibold">{item.name}</span>
                      {!item.isAvailable ? <span className="ml-2 text-sm text-coffee/70">(no disponible)</span> : null}
                      {item.availableFrom || item.availableUntil ? (
                        <span className="block text-sm text-matcha">
                          Temporada {item.availableFrom ?? "…"} a {item.availableUntil ?? "…"}
                        </span>
                      ) : null}
                    </span>
                    <span className="text-right text-sm">
                      {item.prices.map((p) => (
                        <span key={p.sizeLabel} className="block">
                          {p.sizeLabel !== "Único" ? `${p.sizeLabel} ` : ""}
                          {formatMxn(p.priceMxn)}
                        </span>
                      ))}
                    </span>
                  </button>
                </li>
              ),
            )}
          </ul>
        </section>
      ))}

      {editingId === "new" ? (
        <MenuItemForm
          cafeId={cafeId}
          categories={selectable}
          initial={emptyDraft(selectable[0]?.key ?? "")}
          onDone={() => setEditingId(null)}
        />
      ) : (
        <Button variant="secondary" onClick={() => setEditingId("new")}>
          + Agregar producto
        </Button>
      )}
    </div>
  );
}

function MenuItemForm({
  cafeId,
  categories,
  initial,
  onDone,
}: {
  cafeId: string;
  categories: MenuCategory[];
  initial: Draft;
  onDone: () => void;
}) {
  const [draft, setDraft] = useState<Draft>(initial);
  const save = useActionFeedback<{ id: string }>();
  const remove = useActionFeedback();
  const set = <K extends keyof Draft>(key: K, value: Draft[K]) => setDraft((d) => ({ ...d, [key]: value }));
  const setPrice = (index: number, patch: Partial<Draft["prices"][number]>) =>
    set(
      "prices",
      draft.prices.map((p, i) => (i === index ? { ...p, ...patch } : p)),
    );
  const errors = save.result && !save.result.ok ? save.result.fieldErrors ?? {} : {};

  function submit() {
    const payload = {
      id: draft.id,
      categoryKey: draft.categoryKey,
      name: draft.name,
      description: draft.description,
      tags: draft.tags.split(",").map((t) => t.trim()).filter(Boolean),
      isAvailable: draft.isAvailable,
      availableFrom: draft.availableFrom,
      availableUntil: draft.availableUntil,
      prices: draft.prices.filter((p) => p.priceMxn !== "").map((p) => ({ sizeLabel: p.sizeLabel.trim() || "Único", priceMxn: p.priceMxn })),
    };
    save.run(() => saveMenuItem(cafeId, payload), onDone);
  }

  return (
    <div className="flex flex-col gap-3 rounded-xl border border-coffee/40 bg-white/80 p-3">
      <Field label="Producto" htmlFor="mi-name" errors={errors.name}>
        <TextInput id="mi-name" value={draft.name} onChange={(e) => set("name", e.target.value)} />
      </Field>
      <Field label="Categoría" htmlFor="mi-cat" errors={errors.categoryKey}>
        <Select id="mi-cat" value={draft.categoryKey} onChange={(e) => set("categoryKey", e.target.value)}>
          {categories.map((c) => (
            <option key={c.key} value={c.key}>
              {c.label}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Descripción" htmlFor="mi-desc">
        <TextInput id="mi-desc" value={draft.description} onChange={(e) => set("description", e.target.value)} />
      </Field>

      <fieldset className="flex flex-col gap-2">
        <legend className="font-semibold">Precios (MXN)</legend>
        {draft.prices.map((p, i) => (
          <div key={i} className="flex items-center gap-2">
            <TextInput aria-label="Presentación" placeholder="12 oz" value={p.sizeLabel} onChange={(e) => setPrice(i, { sizeLabel: e.target.value })} />
            <TextInput
              aria-label="Precio"
              type="number"
              inputMode="decimal"
              min={0}
              placeholder="$"
              value={p.priceMxn}
              onChange={(e) => setPrice(i, { priceMxn: e.target.value })}
            />
            <Button variant="ghost" onClick={() => set("prices", draft.prices.filter((_, j) => j !== i))}>
              Quitar
            </Button>
          </div>
        ))}
        {errors.prices?.map((e) => (
          <p key={e} className="text-sm text-red-700">
            {e}
          </p>
        ))}
        <Button variant="ghost" onClick={() => set("prices", [...draft.prices, { sizeLabel: "", priceMxn: "" }])}>
          + Presentación
        </Button>
      </fieldset>

      <Field label="Etiquetas" htmlFor="mi-tags" hint="Separadas por coma: vegano, sin lactosa, de temporada">
        <TextInput id="mi-tags" value={draft.tags} onChange={(e) => set("tags", e.target.value)} />
      </Field>

      <details>
        <summary className="cursor-pointer font-semibold text-coffee">Temporada y disponibilidad</summary>
        <div className="mt-2 grid grid-cols-2 gap-3">
          <Field label="Desde" htmlFor="mi-from">
            <TextInput id="mi-from" type="date" value={draft.availableFrom} onChange={(e) => set("availableFrom", e.target.value)} />
          </Field>
          <Field label="Hasta" htmlFor="mi-until" errors={errors.availableUntil}>
            <TextInput id="mi-until" type="date" value={draft.availableUntil} onChange={(e) => set("availableUntil", e.target.value)} />
          </Field>
        </div>
        <label className="mt-2 flex min-h-11 items-center gap-3">
          <input type="checkbox" className="size-5 accent-coffee" checked={draft.isAvailable} onChange={(e) => set("isAvailable", e.target.checked)} />
          Disponible actualmente
        </label>
      </details>

      <div className="flex flex-wrap gap-2">
        <Button disabled={save.pending} onClick={submit}>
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
              if (id && window.confirm(`¿Borrar ${draft.name}?`)) remove.run(() => deleteMenuItem(id), onDone);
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
