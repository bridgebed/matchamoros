"use client";

import { useState } from "react";
import { AttributeIcon } from "@/modules/cafes";
import { attributeGroupLabel } from "@/modules/cafes/domain";
import { groupBy } from "@/shared/lib/collections";
import { Segmented } from "@/shared/ui/segmented";
import type { CatalogKind, Catalogs } from "../domain/catalogs";
import { AttributeForm, CategoryForm, DimensionForm } from "./catalog-forms";
import { CatalogList } from "./catalog-list";

const TABS: { value: CatalogKind; label: string }[] = [
  { value: "attributes", label: "Características" },
  { value: "categories", label: "Menú" },
  { value: "dimensions", label: "Visitas" },
];

const count = (n: number, one: string, many: string) => (n === 0 ? "Sin usar" : `${n} ${n === 1 ? one : many}`);

/** Los catálogos que antes solo se cambiaban con SQL, uno por pestaña. */
export function CatalogDesk({ attributes, categories, dimensions }: Catalogs) {
  const [tab, setTab] = useState<CatalogKind>("attributes");
  const roots = categories.filter((c) => c.parentKey === null);

  return (
    <>
      <Segmented label="Qué quieres cambiar" options={TABS} value={tab} onChange={(v) => v && setTab(v)} size="sm" />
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
              icon: <AttributeIcon icon={a.icon} />,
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
                summary: d.uses === 0 ? "Sin usar en tus visitas" : `En ${count(d.uses, "visita tuya", "visitas tuyas")}`,
                form: <DimensionForm entry={d} />,
              })),
            },
          ]}
        />
      ) : null}
    </>
  );
}
