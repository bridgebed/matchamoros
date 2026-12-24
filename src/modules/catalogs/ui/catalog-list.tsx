"use client";

import { useState, type ReactNode } from "react";
import { Button, StatusMessage } from "@/shared/ui/form";
import { ChevronIcon } from "@/shared/ui/icons";
import { Sheet } from "@/shared/ui/sheet";
import { SheetRow } from "@/shared/ui/sheet-row";
import { useNotify } from "@/shared/ui/toast";
import { useActionFeedback } from "@/shared/ui/use-action-feedback";
import { reorderCatalog } from "../actions/catalog-actions";
import { moveKey, sortByKeys, type CatalogKind } from "../domain/catalogs";

interface Item {
  key: string;
  label: string;
  summary: string;
  icon?: ReactNode;
  form: ReactNode;
}

interface Group {
  key: string;
  title?: string;
  /** Editor del grupo mismo, cuando el grupo también es un registro. */
  headForm?: ReactNode;
  items: Item[];
}

/** Lista de un catálogo: tocar un renglón lo edita; «Ordenar» cambia los renglones por flechas y guarda al final. */
export function CatalogList({
  kind,
  intro,
  addLabel,
  addForm,
  groups,
}: {
  kind: CatalogKind;
  intro: string;
  addLabel: string;
  addForm: ReactNode;
  groups: Group[];
}) {
  const [adding, setAdding] = useState(false);
  /** Mientras se ordena, todas las claves en su orden nuevo. */
  const [order, setOrder] = useState<string[] | null>(null);
  const { pending, result, run, reset } = useActionFeedback();
  const notify = useNotify();

  function startOrdering() {
    reset();
    setOrder(groups.flatMap((g) => [...(g.headForm ? [g.key] : []), ...g.items.map((i) => i.key)]));
  }

  return (
    <>
      <p>{intro}</p>
      <div className="flex gap-2">
        {order ? (
          <>
            <Button variant="secondary" className="flex-1" disabled={pending} onClick={() => setOrder(null)}>
              Cancelar
            </Button>
            <Button
              className="flex-1"
              disabled={pending}
              onClick={() =>
                run(
                  () => reorderCatalog({ kind, keys: order }),
                  () => {
                    setOrder(null);
                    notify("Orden guardado");
                  },
                )
              }
            >
              {pending ? "Guardando..." : "Guardar orden"}
            </Button>
          </>
        ) : (
          <>
            <Button className="flex-[2]" onClick={() => setAdding(true)}>
              {addLabel}
            </Button>
            <Button variant="secondary" className="flex-1" onClick={startOrdering}>
              Ordenar
            </Button>
          </>
        )}
      </div>
      {result && !result.ok ? <StatusMessage ok={false}>{result.error}</StatusMessage> : null}

      {groups.map((group) => {
        const siblings = group.items.map((i) => i.key);
        return (
          <section key={group.key} aria-label={group.title} className="flex flex-col gap-2">
            {group.title ? (
              <div className="mt-2 flex min-h-11 items-center justify-between gap-3">
                <h2 className="font-serif text-xl font-semibold">{group.title}</h2>
                {group.headForm && !order ? <EditGroup title={group.title}>{group.headForm}</EditGroup> : null}
              </div>
            ) : null}
            {group.items.length === 0 ? <p className="text-sm text-forest">Todavía no tiene categorías.</p> : null}
            {order
              ? sortByKeys(group.items, order).map((item, i) => (
                  <div key={item.key} className="flex min-h-16 items-center gap-1 rounded-3xl bg-card py-2 pl-4 pr-2 shadow-soft">
                    <span className="min-w-0 flex-1 font-extrabold">{item.label}</span>
                    <MoveButton
                      label={`Subir ${item.label}`}
                      up
                      disabled={i === 0}
                      onClick={() => setOrder(moveKey(order, siblings, item.key, -1))}
                    />
                    <MoveButton
                      label={`Bajar ${item.label}`}
                      disabled={i === siblings.length - 1}
                      onClick={() => setOrder(moveKey(order, siblings, item.key, 1))}
                    />
                  </div>
                ))
              : group.items.map((item) => (
                  <SheetRow
                    key={item.key}
                    title={item.label}
                    sheetTitle="Editar"
                    summary={
                      <span className="flex items-center gap-1.5">
                        {item.icon}
                        {item.summary}
                      </span>
                    }
                  >
                    {item.form}
                  </SheetRow>
                ))}
          </section>
        );
      })}

      <Sheet open={adding} title={addLabel} onClose={() => setAdding(false)} onDone={(m) => m && notify(m)}>
        {addForm}
      </Sheet>
    </>
  );
}

function EditGroup({ title, children }: { title: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const notify = useNotify();
  return (
    <>
      <Button variant="ghost" aria-label={`Editar el grupo ${title}`} onClick={() => setOpen(true)}>
        Editar
      </Button>
      <Sheet open={open} title="Editar grupo" onClose={() => setOpen(false)} onDone={(m) => m && notify(m)}>
        {children}
      </Sheet>
    </>
  );
}

const MoveButton = ({ label, up = false, disabled, onClick }: { label: string; up?: boolean; disabled: boolean; onClick: () => void }) => (
  <button
    type="button"
    aria-label={label}
    disabled={disabled}
    onClick={onClick}
    className="flex size-11 shrink-0 items-center justify-center rounded-full bg-leaf text-forest disabled:opacity-35"
  >
    <ChevronIcon size={20} className={up ? "-rotate-90" : "rotate-90"} />
  </button>
);
