"use client";

import { useState, type ReactNode } from "react";
import { normalizeText } from "@/shared/lib/text";
import { Button, Field, StatusMessage, TextInput } from "@/shared/ui/form";
import { useNotify } from "@/shared/ui/toast";
import { useActionFeedback } from "@/shared/ui/use-action-feedback";
import { linkBranch, unlinkBranch } from "../actions/brand-actions";
import { brandNameFor, type BranchCafe, type BranchOptions } from "../domain/brand";

/** Resultados que se muestran al buscar: con más, conviene escribir otra letra. */
const MAX_RESULTS = 6;

/** Liga y separa las sucursales de una misma marca (solo administrador). Se guarda al tocar. */
export function BranchEditor({ cafe, options }: { cafe: BranchCafe; options: BranchOptions }) {
  const [search, setSearch] = useState("");
  const { pending, result, run } = useActionFeedback();
  const notify = useNotify();
  const { brand, branches, suggestions, others } = options;

  const wanted = normalizeText(search);
  const found = wanted ? others.filter((c) => normalizeText(`${c.name} ${c.neighborhood ?? ""}`).includes(wanted)).slice(0, MAX_RESULTS) : [];

  const link = (other: BranchCafe) =>
    run(() => linkBranch(cafe.id, other.id, brandNameFor(cafe.name, other.name)), () => {
      setSearch("");
      notify(`${other.name} quedó ligada`);
    });
  const unlink = (other: BranchCafe) => run(() => unlinkBranch(other.id), () => notify(`${other.name} ya no está ligada`));

  const linkButton = (other: BranchCafe) => (
    <Button disabled={pending} aria-label={`Ligar ${other.name}`} onClick={() => link(other)}>
      Ligar
    </Button>
  );

  return (
    <>
      <p className="text-sm text-forest">
        Cada sucursal conserva su ficha y su pin. En la ficha pública de cada una salen las demás que estén publicadas.
      </p>
      {brand && branches.length > 0 ? (
        <CafeList title={`Marca: ${brand.name}`}>
          {branches.map((c) => (
            <CafeRow key={c.id} name={c.name} detail={c.neighborhood}>
              <Button variant="ghost" disabled={pending} aria-label={`Separar ${c.name}`} onClick={() => unlink(c)}>
                Separar
              </Button>
            </CafeRow>
          ))}
        </CafeList>
      ) : null}
      {suggestions.length > 0 ? (
        <CafeList title="Podría ser de la misma marca">
          {suggestions.map((c) => (
            <CafeRow key={c.id} name={c.name} detail={[c.neighborhood, c.hint].filter(Boolean).join(" · ")}>
              {linkButton(c)}
            </CafeRow>
          ))}
        </CafeList>
      ) : null}
      <Field label="Buscar otra cafetería" htmlFor="branch-search">
        <TextInput id="branch-search" type="search" autoComplete="off" value={search} onChange={(e) => setSearch(e.target.value)} />
      </Field>
      {found.length > 0 ? (
        <CafeList title="Resultados">
          {found.map((c) => (
            <CafeRow key={c.id} name={c.name} detail={c.neighborhood}>
              {linkButton(c)}
            </CafeRow>
          ))}
        </CafeList>
      ) : wanted ? (
        <p role="status" className="text-sm text-forest">
          No hay otra cafetería con ese nombre.
        </p>
      ) : null}
      {result && !result.ok ? <StatusMessage ok={false}>{result.error}</StatusMessage> : null}
    </>
  );
}

function CafeList({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-2">
      <h3 className="font-extrabold text-forest">{title}</h3>
      <ul className="divide-y divide-cream rounded-3xl bg-card px-4 shadow-soft">{children}</ul>
    </section>
  );
}

function CafeRow({ name, detail, children }: { name: string; detail: string | null; children: ReactNode }) {
  return (
    <li className="flex min-h-14 items-center justify-between gap-3 py-2">
      <span className="min-w-0">
        <span className="block font-bold wrap-anywhere">{name}</span>
        {detail ? <span className="block text-sm text-forest">{detail}</span> : null}
      </span>
      {children}
    </li>
  );
}
