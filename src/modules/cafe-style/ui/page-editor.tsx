"use client";

import { useState } from "react";
import type { ActionResult } from "@/shared/lib/errors";
import { moveKey } from "@/shared/lib/collections";
import { Button, Field, StatusMessage, TextArea, TextInput } from "@/shared/ui/form";
import { MoveButton } from "@/shared/ui/move-button";
import { Segmented } from "@/shared/ui/segmented";
import { SheetFooter, useSheet } from "@/shared/ui/sheet";
import { Switch } from "@/shared/ui/switch";
import { useActionFeedback } from "@/shared/ui/use-action-feedback";
import { saveCafeStyle } from "../actions/style-actions";
import type { SavedStyle } from "../data/style-repository";
import {
  allBlocks,
  cafePageSchema,
  MAX_LINK_LABEL,
  MAX_STORY_TEXT,
  MAX_STORY_TITLE,
  PAGE_BACKGROUNDS,
  PAGE_BLOCKS,
  PAGE_TEMPLATES,
  type CafePage,
  type PageBackground,
  type PageBlock,
  type PageTemplate,
} from "../domain/page";
import { CafeBadge } from "./cafe-badge";

const BLOCK_LABELS = Object.fromEntries(PAGE_BLOCKS.map((b) => [b.key, b.label])) as Record<PageBlock, string>;

/** Página de una cafetería Pro: plantilla, fondo y bloques en el orden que quiera. */
export function PageEditor({ cafeId, name, coverUrl, saved }: { cafeId: string; name: string; coverUrl: string | null; saved: SavedStyle }) {
  const [page, setPage] = useState<CafePage>(saved.style.page);
  const [order, setOrder] = useState(() => allBlocks(saved.style.page.blocks));
  const { pending, result, run } = useActionFeedback();
  const sheet = useSheet();
  const change = (changes: Partial<CafePage>) => setPage((p) => ({ ...p, ...changes }));
  const isOn = (key: PageBlock) => page.blocks.includes(key);
  const toggle = (key: PageBlock, on: boolean) => change({ blocks: on ? [...page.blocks, key] : page.blocks.filter((k) => k !== key) });

  // Prendidos pero sin nada que mostrar: se avisa, porque en la página no saldrían.
  const missing: Partial<Record<PageBlock, string>> = {
    story: page.storyText.trim() ? undefined : "Escribe algo para que salga.",
    link: page.linkLabel.trim() && page.linkUrl.trim() ? undefined : "Falta el texto o el enlace para que salga.",
  };

  async function save(): Promise<ActionResult> {
    // Se revisa aquí también para decir qué corregir, y no solo que algo está mal.
    const parsed = cafePageSchema.safeParse({ ...page, blocks: order.filter(isOn) });
    if (!parsed.success) return { ok: false, error: `${parsed.error.issues[0]?.message ?? "Revisa los datos"}.` };
    return saveCafeStyle(cafeId, { ...saved.style, page: parsed.data }, saved.logoPath);
  }

  return (
    <div className="flex flex-col gap-6" data-cafe-color={saved.style.color}>
      <fieldset>
        <legend className="mb-2.5 font-serif text-xl font-semibold">Plantilla</legend>
        <div className="grid grid-cols-3 gap-2.5">
          {PAGE_TEMPLATES.map((t) => {
            const checked = page.template === t.key;
            return (
              <label
                key={t.key}
                className="flex cursor-pointer flex-col gap-1.5 rounded-2xl text-center text-sm font-extrabold has-focus-visible:outline-2 has-focus-visible:outline-offset-4 has-focus-visible:outline-forest"
              >
                <input type="radio" name="page-template" className="sr-only" checked={checked} onChange={() => change({ template: t.key })} />
                <span className={`overflow-hidden rounded-2xl ${checked ? "ring-3 ring-forest ring-offset-2 ring-offset-paper" : "ring-1 ring-latte"}`}>
                  <TemplateThumb template={t.key} background={page.background} name={name} coverUrl={coverUrl} saved={saved} />
                </span>
                {t.label}
              </label>
            );
          })}
        </div>
        <p className="mt-2 text-sm">{PAGE_TEMPLATES.find((t) => t.key === page.template)?.hint}</p>
      </fieldset>

      <Segmented<PageBackground>
        label="Fondo"
        options={PAGE_BACKGROUNDS.map((b) => ({ value: b.key, label: b.label }))}
        value={page.background}
        onChange={(v) => v && change({ background: v })}
      />

      <section aria-labelledby="page-blocks" className="flex flex-col gap-2">
        <h3 id="page-blocks" className="font-serif text-xl font-semibold">
          Bloques
        </h3>
        <p className="-mt-1 text-sm">Prende los que quieras y acomódalos con las flechas. El nombre, la calificación y cómo llegar siempre salen.</p>
        <ul className="flex flex-col gap-2">
          {order.map((key, i) => (
            <li key={key} className="flex flex-col gap-3 rounded-2xl bg-card py-1.5 pl-4 pr-2 shadow-soft">
              <div className="flex items-center gap-1">
                <span className={`min-w-0 flex-1 font-extrabold ${isOn(key) ? "" : "opacity-60"}`}>{BLOCK_LABELS[key]}</span>
                <MoveButton label={`Subir ${BLOCK_LABELS[key]}`} up disabled={i === 0} onClick={() => setOrder(moveKey(order, order, key, -1))} />
                <MoveButton
                  label={`Bajar ${BLOCK_LABELS[key]}`}
                  disabled={i === order.length - 1}
                  onClick={() => setOrder(moveKey(order, order, key, 1))}
                />
                <Switch hideLabel label={`Mostrar ${BLOCK_LABELS[key]}`} checked={isOn(key)} onChange={(on) => toggle(key, on)} />
              </div>
              {key === "story" && isOn(key) ? (
                <div className="flex flex-col gap-3 pb-3 pr-2">
                  <Field label="Título" htmlFor="story-title">
                    <TextInput
                      id="story-title"
                      maxLength={MAX_STORY_TITLE}
                      placeholder="Nuestra historia"
                      value={page.storyTitle}
                      onChange={(e) => change({ storyTitle: e.target.value })}
                    />
                  </Field>
                  <Field label="Texto" htmlFor="story-text" hint={`${page.storyText.length}/${MAX_STORY_TEXT}`}>
                    <TextArea
                      id="story-text"
                      rows={5}
                      maxLength={MAX_STORY_TEXT}
                      placeholder="Cómo empezó, quién prepara el café…"
                      value={page.storyText}
                      onChange={(e) => change({ storyText: e.target.value })}
                    />
                  </Field>
                </div>
              ) : null}
              {key === "link" && isOn(key) ? (
                <div className="flex flex-col gap-3 pb-3 pr-2">
                  <Field label="Texto del botón" htmlFor="link-label">
                    <TextInput
                      id="link-label"
                      maxLength={MAX_LINK_LABEL}
                      placeholder="Pide por WhatsApp"
                      value={page.linkLabel}
                      onChange={(e) => change({ linkLabel: e.target.value })}
                    />
                  </Field>
                  <Field label="Enlace" htmlFor="link-url">
                    <TextInput
                      id="link-url"
                      type="url"
                      inputMode="url"
                      autoCapitalize="none"
                      placeholder="wa.me/52868…"
                      value={page.linkUrl}
                      onChange={(e) => change({ linkUrl: e.target.value })}
                    />
                  </Field>
                </div>
              ) : null}
              {isOn(key) && missing[key] ? <p className="-mt-2 pb-2 text-sm text-clay-deep">{missing[key]}</p> : null}
            </li>
          ))}
        </ul>
      </section>

      {/* La hoja es larga: el error se queda a la vista, justo arriba de los botones. */}
      {result && !result.ok ? (
        <div className="sticky bottom-24 z-10 bg-paper">
          <StatusMessage ok={false}>{result.error}</StatusMessage>
        </div>
      ) : null}
      <SheetFooter>
        <Button disabled={pending} onClick={() => run(save, () => sheet?.done("Página guardada"))}>
          {pending ? "Guardando..." : "Guardar página"}
        </Button>
      </SheetFooter>
    </div>
  );
}

/** Miniatura de una plantilla con la foto, el logotipo y el color de la cafetería. */
function TemplateThumb({
  template,
  background,
  name,
  coverUrl,
  saved,
}: {
  template: PageTemplate;
  background: PageBackground;
  name: string;
  coverUrl: string | null;
  saved: SavedStyle;
}) {
  const badge = <CafeBadge logoUrl={saved.logoUrl} seal={saved.style.seal} name={name} className="size-8 ring-2 [&_svg]:size-4" />;
  const photo = coverUrl ? (
    // eslint-disable-next-line @next/next/no-img-element -- ya viene comprimida y servida por Supabase
    <img src={coverUrl} alt="" className="size-full object-cover" />
  ) : null;
  const line = <span className="h-1.5 w-full rounded-full bg-latte" />;
  const button = <span className="h-3 w-full rounded-md bg-forest" />;
  return (
    <span aria-hidden className={`flex h-40 flex-col gap-1.5 ${background === "color" ? "bg-leaf" : "bg-paper"}`}>
      {template === "clasica" ? (
        <>
          <span className="block h-16 shrink-0 bg-forest">{photo}</span>
          <span className="relative mx-2 -mt-5 flex flex-col items-start gap-1.5 rounded-lg bg-card p-1.5">
            {badge}
            {line}
            {button}
          </span>
        </>
      ) : null}
      {template === "vitrina" ? (
        <>
          <span className="relative block h-26 shrink-0 bg-forest">
            {photo}
            <span className="absolute inset-0 flex items-end bg-linear-to-t from-black/75 to-transparent p-2">{badge}</span>
          </span>
          <span className="mx-2 flex flex-col gap-1.5">
            {line}
            {button}
          </span>
        </>
      ) : null}
      {template === "cartel" ? (
        <>
          <span className="flex h-22 shrink-0 flex-col items-center justify-center gap-2 bg-forest">
            {badge}
            <span className="h-1.5 w-12 rounded-full bg-paper" />
          </span>
          <span className="mx-2 flex flex-col gap-1.5">
            {button}
            <span className="block h-8 overflow-hidden rounded-md bg-latte">{photo}</span>
          </span>
        </>
      ) : null}
    </span>
  );
}
