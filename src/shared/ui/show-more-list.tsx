"use client";

import { useState, type ReactNode } from "react";
import { Button } from "./form";

/** Lista que enseña unos cuantos renglones y el resto por partes, para que nunca crezca sin límite. */
export function ShowMoreList({ items, step = 20 }: { items: { key: string; node: ReactNode }[]; step?: number }) {
  const [visible, setVisible] = useState(step);
  const rest = items.length - visible;
  return (
    <>
      <ul className="flex flex-col gap-2">
        {items.slice(0, visible).map(({ key, node }) => (
          <li key={key}>{node}</li>
        ))}
      </ul>
      {rest > 0 ? (
        <Button variant="secondary" onClick={() => setVisible(visible + step)}>
          Ver {Math.min(rest, step)} más de {rest}
        </Button>
      ) : null}
    </>
  );
}
