"use client";

import { useState } from "react";
import { KIND_COLORS } from "@/modules/happenings";
import { attributeGroupLabel } from "@/modules/cafes/domain";
import { groupBy } from "@/shared/lib/collections";
import { plural } from "@/shared/lib/text";
import { NamedIcon } from "@/shared/ui/named-icon";
import type { CatalogKind, Catalogs } from "../domain/catalogs";
import { AttributeForm, CategoryForm, DimensionForm, HappeningKindForm, MoodForm } from "./catalog-forms";
import { CatalogList } from "./catalog-list";

const TABS: { value: CatalogKind; label: string }[] = [
  { value: "attributes", label: "Características" },
  { value: "categories", label: "Categorías del menú" },
  { value: "happeningKinds", label: "Tipos de evento" },
  { value: "dimensions", label: "Calificaciones" },
  { value: "moods", label: "Estados de ánimo" },
];

const count = (n: number, one: string, many: string) => (n === 0 ? "Sin usar" : plural(n, one, many));
const ownVisits = (n: number) => (n === 0 ? "Sin usar en tus visitas" : `En ${count(n, "visita tuya", "visitas tuyas")}`);

/** Los catálogos que antes solo se cambiaban con SQL, uno por pestaña. */
export function CatalogDesk({ attributes, categories, happeningKinds, dimensions, moods }: Catalogs) {
  const [tab, setTab] = useState<CatalogKind>("attributes");
  const roots = categories.filter((c) => c.parentKey === null);

  return (
    <>
      <div role="group" aria-label="Qué quieres cambiar" className="flex flex-wrap gap-2">
        {TABS.map(({ value, label }) => (
          <button
            key={value}
            type="button"
            aria-pressed={tab === value}
            onClick={() => setTab(value)}
            className={`min-h-11 rounded-full px-4 text-sm font-extrabold ${tab === value ? "bg-forest text-paper" : "bg-cream text-ink"}`}
          >
            {label}
          </button>
        ))}
      </div>
      {tab === "attributes" ? (
        <CatalogList
          key={tab}
          kind={tab}
          intro="Lo que puedes marcar en «Cómo es» de cada cafetería. En el directorio salen en la ficha, y las de sí o no también como filtros."
          addLabel="Agregar característica"
          addForm={<AttributeForm all={attributes} />}
          groups={groupBy(attributes, (a) => a.group).map(([group, items]) => ({
            key: group,
            title: attributeGroupLabel(group),
            items: items.map((a) => ({
              key: a.key,
              label: a.label,
              icon: <NamedIcon icon={a.icon} />,
              summary: [count(a.uses, "cafetería", "cafeterías"), a.options.join(", "), a.isVisible ? "" : "Oculta en el directorio"]
                .filter(Boolean)
                .join(" · "),
              form: <AttributeForm entry={a} all={attributes} />,
            })),
          }))}
        />
      ) : null}
      {tab === "categories" ? (
        <CatalogList
          key={tab}
          kind={tab}
          intro="Cómo se ordena el menú de cada cafetería. Las de Bebidas también son filtros del directorio."
          addLabel="Agregar categoría"
          addForm={<CategoryForm all={categories} />}
          groups={roots.map((root) => ({
            key: root.key,
            title: root.label,
            headForm: <CategoryForm entry={root} all={categories} />,
            items: categories
              .filter((c) => c.parentKey === root.key)
              .map((c) => ({
                key: c.key,
                label: c.label,
                summary: count(c.uses, "producto", "productos"),
                form: <CategoryForm entry={c} all={categories} />,
              })),
          }))}
        />
      ) : null}
      {tab === "happeningKinds" ? (
        <CatalogList
          key={tab}
          kind={tab}
          intro="Lo que eliges en «¿Qué es?» al registrar un evento o una promo. Su nombre, ícono y color salen en el directorio."
          addLabel="Agregar tipo"
          addForm={<HappeningKindForm all={happeningKinds} />}
          groups={[
            {
              key: "todos",
              items: happeningKinds.map((k) => ({
                key: k.key,
                label: k.label,
                icon: (
                  <span className={`flex size-7 items-center justify-center rounded-full ${KIND_COLORS[k.color].fill} ${KIND_COLORS[k.color].ink}`}>
                    <NamedIcon icon={k.icon} size={16} />
                  </span>
                ),
                summary: [count(k.uses, "registrado", "registrados"), k.hint].filter(Boolean).join(" · "),
                form: <HappeningKindForm entry={k} all={happeningKinds} />,
              })),
            },
          ]}
        />
      ) : null}
      {tab === "moods" ? (
        <CatalogList
          key={tab}
          kind={tab}
          intro="Lo que eliges en «¿Cómo te sentías?» al registrar una visita."
          addLabel="Agregar estado"
          addForm={<MoodForm />}
          groups={[
            {
              key: "todos",
              items: moods.map((m) => ({
                key: m.key,
                label: `${m.emoji} ${m.label}`,
                summary: ownVisits(m.uses),
                form: <MoodForm entry={m} />,
              })),
            },
          ]}
        />
      ) : null}
      {tab === "dimensions" ? (
        <CatalogList
          key={tab}
          kind={tab}
          intro="Los aspectos que calificas con granos al registrar una visita."
          addLabel="Agregar aspecto"
          addForm={<DimensionForm />}
          groups={[
            {
              key: "todos",
              items: dimensions.map((d) => ({
                key: d.key,
                label: d.label,
                summary: ownVisits(d.uses),
                form: <DimensionForm entry={d} />,
              })),
            },
          ]}
        />
      ) : null}
    </>
  );
}
