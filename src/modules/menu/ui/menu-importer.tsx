"use client";

import { useMemo, useState } from "react";
import { Button, StatusMessage, TextArea } from "@/shared/ui/form";
import { useActionFeedback } from "@/shared/ui/use-action-feedback";
import { importMenu, type MenuImportResult } from "../actions/import-menu-actions";
import { menuImportPrompt, parseMenuImportText, planMenuImport, type MenuPlanItem } from "../domain/import";
import type { MenuCategory, MenuItem } from "../data/menu-repository";

const money = (n: number) => `$${n.toLocaleString("es-MX")}`;

/** Pegar JSON del menú → vista previa → importar. Usa la misma lógica que el servidor (DRY). */
export function MenuImporter({ cafeId, categories, items }: { cafeId: string; categories: MenuCategory[]; items: MenuItem[] }) {
  const [text, setText] = useState("");
  const [copied, setCopied] = useState(false);
  const result = useActionFeedback<MenuImportResult>();
  const prompt = useMemo(() => menuImportPrompt(categories), [categories]);

  const preview = useMemo(() => {
    if (!text.trim()) return null;
    const parsed = parseMenuImportText(text);
    if ("error" in parsed) return { error: parsed.error };
    return { plan: planMenuImport(parsed.rows, items, categories) };
  }, [text, items, categories]);

  const plan: MenuPlanItem[] = (preview && "plan" in preview ? preview.plan : undefined) ?? [];
  const creates = plan.filter((p) => p.action === "create");
  const updates = plan.filter((p) => p.action === "update");
  const skips = plan.filter((p) => p.action === "skip");
  const labelOf = (key: string) => categories.find((c) => c.key === key)?.label ?? key;

  if (result.result?.ok) {
    const { created, updated, skipped } = result.result.data;
    return (
      <div className="flex flex-col gap-3">
        <StatusMessage ok>
          Listo: {created} agregados, {updated} con precio actualizado{skipped ? ` y ${skipped} saltados` : ""}.
        </StatusMessage>
        <Button
          variant="secondary"
          onClick={() => {
            setText("");
            result.reset();
          }}
        >
          Importar otra lista
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <details className="rounded-xl bg-cream/60 p-3 text-sm">
        <summary className="cursor-pointer font-semibold">¿Cómo saco el JSON? (prompt para Duet)</summary>
        <p className="mt-2">Mándale a Duet la foto del menú con este texto y pega aquí lo que te conteste:</p>
        <pre className="mt-2 whitespace-pre-wrap rounded-lg bg-white/80 p-2 font-mono text-xs">{prompt}</pre>
        <Button
          variant="secondary"
          className="mt-2"
          onClick={() => {
            void navigator.clipboard?.writeText(prompt).then(() => setCopied(true));
          }}
        >
          {copied ? "Copiado ✓" : "Copiar prompt"}
        </Button>
      </details>

      <TextArea
        aria-label="JSON del menú"
        rows={8}
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder='[{"name": "Latte", "category": "espresso", "prices": [{"size": "Chico", "price": 55}]}]'
        className="font-mono text-sm"
      />

      {preview && "error" in preview ? <StatusMessage ok={false}>{preview.error}</StatusMessage> : null}

      {creates.length > 0 ? (
        <section>
          <h3 className="mb-2 font-serif text-xl">Se agregarán ({creates.length})</h3>
          <ul className="flex flex-col gap-2">
            {creates.map((p, i) =>
              p.action === "create" ? (
                <li key={`${p.name}-${i}`} className="rounded-xl border border-latte/70 bg-white/60 p-3">
                  <p className="flex justify-between gap-2">
                    <span className="font-semibold">{p.name}</span>
                    <span className="shrink-0 text-sm text-coffee">
                      {p.input.prices.map((x) => (x.sizeLabel === "Único" ? money(x.priceMxn) : `${x.sizeLabel} ${money(x.priceMxn)}`)).join(" · ")}
                    </span>
                  </p>
                  <p className="text-sm text-coffee">{labelOf(p.input.categoryKey)}</p>
                  {p.warnings.length > 0 ? (
                    <p className="mt-1 flex flex-wrap gap-1">
                      {p.warnings.map((w) => (
                        <span key={w} className="rounded-full bg-cream px-2 py-0.5 text-xs text-espresso">
                          {w}
                        </span>
                      ))}
                    </p>
                  ) : null}
                </li>
              ) : null,
            )}
          </ul>
        </section>
      ) : null}

      {updates.length > 0 ? (
        <section>
          <h3 className="mb-2 font-serif text-xl">Se actualizarán precios ({updates.length})</h3>
          <ul className="flex flex-col gap-1">
            {updates.map((p, i) =>
              p.action === "update" ? (
                <li key={`${p.name}-${i}`} className="text-sm">
                  <span className="font-semibold">{p.name}</span>: {p.changes.join(", ")}
                </li>
              ) : null,
            )}
          </ul>
        </section>
      ) : null}

      {skips.length > 0 ? (
        <section>
          <h3 className="mb-2 font-serif text-xl">Se saltarán ({skips.length})</h3>
          <ul className="flex flex-col gap-1">
            {skips.map((p, i) =>
              p.action === "skip" ? (
                <li key={`${p.name}-${i}`} className="text-sm text-coffee">
                  <span className="font-semibold text-espresso">{p.name || "(sin nombre)"}</span>: {p.reason}
                </li>
              ) : null,
            )}
          </ul>
        </section>
      ) : null}

      {result.result && !result.result.ok ? <StatusMessage ok={false}>{result.result.error}</StatusMessage> : null}
      <Button
        disabled={creates.length + updates.length === 0 || result.pending}
        onClick={() => result.run(() => importMenu(cafeId, text))}
      >
        {result.pending ? "Importando…" : `Importar ${creates.length + updates.length} productos`}
      </Button>
    </div>
  );
}
