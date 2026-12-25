"use client";

import { useMemo, useState } from "react";
import { AppLink } from "@/shared/ui/app-link";
import { Button, StatusMessage, TextArea } from "@/shared/ui/form";
import { useActionFeedback } from "@/shared/ui/use-action-feedback";
import { importCafes } from "../actions/import-actions";
import { parseImportText, planImport } from "../domain/import";
import { CAFE_STATUS_LABELS } from "../domain/schemas";

/** Pegar JSON → vista previa → importar. La vista previa usa la misma lógica que el servidor (DRY). */
export function CafeImporter({ existingSlugs }: { existingSlugs: string[] }) {
  const [text, setText] = useState("");
  const [publishReady, setPublishReady] = useState(true);
  const result = useActionFeedback<{ created: number; skipped: number }>();

  const preview = useMemo(() => {
    if (!text.trim()) return null;
    const parsed = parseImportText(text);
    if ("error" in parsed) return { error: parsed.error };
    return { plan: planImport(parsed.rows, existingSlugs, { publishReady }) };
  }, [text, existingSlugs, publishReady]);

  const plan = (preview && "plan" in preview ? preview.plan : undefined) ?? [];
  const creates = plan.filter((p) => p.action === "create");
  const skips = plan.filter((p) => p.action === "skip");

  if (result.result?.ok) {
    return (
      <div className="flex flex-col gap-3">
        <StatusMessage ok>
          Se importaron {result.result.data.created} cafeterías
          {result.result.data.skipped ? ` y se saltaron ${result.result.data.skipped}` : ""}.
        </StatusMessage>
        <AppLink
          href="/diario/cafeterias"
          className="flex min-h-12 items-center justify-center rounded-2xl bg-forest font-semibold text-paper"
        >
          Ver mis cafeterías
        </AppLink>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <TextArea
        aria-label="JSON de cafeterías"
        rows={8}
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder='[{"name": "Mi café", "lat": 25.87, "lng": -97.50, ...}]'
        className="font-mono text-sm"
      />
      <label className="flex min-h-12 items-center gap-3">
        <input
          type="checkbox"
          checked={publishReady}
          onChange={(e) => setPublishReady(e.target.checked)}
          className="h-5 w-5 accent-forest"
        />
        <span>Publicar en el directorio las que tienen ubicación y siguen abiertas</span>
      </label>

      {preview && "error" in preview ? <StatusMessage ok={false}>{preview.error}</StatusMessage> : null}

      {creates.length > 0 ? (
        <section>
          <h3 className="mb-2 font-serif text-xl">Se crearán ({creates.length})</h3>
          <ul className="flex flex-col gap-2">
            {creates.map((p) =>
              p.action === "create" ? (
                <li key={p.input.slug} className="rounded-2xl bg-card shadow-soft p-3">
                  <p className="flex justify-between gap-2">
                    <span className="font-semibold">{p.name}</span>
                    <span className={`shrink-0 text-sm ${p.input.isPublished ? "text-matcha" : "text-forest"}`}>
                      {p.input.isPublished ? "Pública" : "Oculta"}
                    </span>
                  </p>
                  {p.input.neighborhood ? <p className="text-sm text-forest">{p.input.neighborhood}</p> : null}
                  {p.warnings.length > 0 ? (
                    <p className="mt-1 flex flex-wrap gap-1">
                      {p.warnings.map((w) => (
                        <span key={w} className="rounded-full bg-cream px-2 py-0.5 text-xs text-ink">
                          {w}
                        </span>
                      ))}
                    </p>
                  ) : null}
                  {p.input.status !== "active" && p.warnings.length === 0 ? (
                    <p className="text-sm">{CAFE_STATUS_LABELS[p.input.status]}</p>
                  ) : null}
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
                <li key={`${p.name}-${i}`} className="text-sm text-forest">
                  <span className="font-semibold text-ink">{p.name || "(sin nombre)"}</span>: {p.reason}
                </li>
              ) : null,
            )}
          </ul>
        </section>
      ) : null}

      {result.result && !result.result.ok ? <StatusMessage ok={false}>{result.result.error}</StatusMessage> : null}
      <Button
        disabled={creates.length === 0 || result.pending}
        onClick={() => result.run(() => importCafes(text, { publishReady }))}
      >
        {result.pending ? "Importando…" : `Importar ${creates.length} cafeterías`}
      </Button>
    </div>
  );
}
