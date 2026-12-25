"use client";

import { useState } from "react";
import { isSeasonal } from "@/modules/menu/domain";
import { formatMxn } from "@/shared/lib/money";
import type { DirectoryMenuItem } from "../domain/types";

export interface MenuGroup {
  key: string;
  label: string;
  items: DirectoryMenuItem[];
}

const FIRST_ITEMS = 8;

const priceText = (item: DirectoryMenuItem) =>
  item.prices.map((p) => (p.sizeLabel && p.sizeLabel !== "Único" ? `${p.sizeLabel} ${formatMxn(p.priceMxn)}` : formatMxn(p.priceMxn))).join(" · ");

/** Menú por categorías: una a la vez para no hacer una lista eterna, con opción de verlo completo. */
export function ProfileMenu({ groups }: { groups: MenuGroup[] }) {
  const [active, setActive] = useState(groups[0]?.key);
  const [full, setFull] = useState(false);
  const total = groups.reduce((n, g) => n + g.items.length, 0);
  const group = groups.find((g) => g.key === active) ?? groups[0];
  if (!group) return null;
  const preview = group.items.slice(0, FIRST_ITEMS);

  return (
    <div className="flex flex-col gap-2">
      {groups.length > 1 && !full ? (
        <div role="group" aria-label="Categorías del menú" className="-mx-5 flex gap-1.5 overflow-x-auto px-5 pb-1 [scrollbar-width:none]">
          {groups.map((g) => (
            <button
              key={g.key}
              type="button"
              aria-pressed={g.key === group.key}
              onClick={() => setActive(g.key)}
              className={`min-h-11 shrink-0 rounded-full px-4 text-sm font-extrabold ${g.key === group.key ? "bg-forest text-paper" : "bg-cream text-ink"}`}
            >
              {g.label}
            </button>
          ))}
        </div>
      ) : null}

      {full ? (
        groups.map((g) => (
          <section key={g.key}>
            {groups.length > 1 ? <h3 className="mt-2 font-extrabold text-forest">{g.label}</h3> : null}
            <MenuList items={g.items} />
          </section>
        ))
      ) : (
        <MenuList items={preview} />
      )}

      {full || preview.length < total ? (
        <button type="button" onClick={() => setFull(!full)} className="min-h-11 self-start text-sm font-extrabold text-forest underline">
          {full ? "Ver menos" : `Ver el menú completo (${total})`}
        </button>
      ) : null}
    </div>
  );
}

function MenuList({ items }: { items: DirectoryMenuItem[] }) {
  return (
    <ul>
      {items.map((item) => (
        <li key={item.name} className="flex justify-between gap-3 border-b border-dashed border-latte py-2.5 last:border-b-0">
          <span className="min-w-0">
            {item.name}
            {isSeasonal(item) ? <span className="ml-2 inline-block rounded-full bg-season px-2 py-0.5 text-xs font-extrabold text-ink">temporada</span> : null}
          </span>
          <span className="shrink-0 text-right font-bold">{priceText(item)}</span>
        </li>
      ))}
    </ul>
  );
}
