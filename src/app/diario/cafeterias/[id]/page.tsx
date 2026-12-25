import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { z } from "zod";
import { PageEditor, StyleEditor } from "@/modules/cafe-style";
import { CAFE_COLORS, limitToPlan, PAGE_TEMPLATES } from "@/modules/cafe-style/domain";
import { getStyleRepository } from "@/modules/cafe-style/server";
import {
  AttributePicker,
  CAFE_STATUS_LABELS,
  CafeBasicsForm,
  CafeContactForm,
  CafeLocationForm,
  CafePreviewCard,
  HoursEditor,
  ProfileProgressCard,
  PublishSwitch,
  SpecialDaysEditor,
} from "@/modules/cafes";
import {
  describeGaps,
  describeSchedule,
  describeSpecialDay,
  gapsOf,
  isMarked,
  PROFILE_GAPS,
  profileProgress,
  specialDayLabel,
  toLocalMoment,
  upcomingSpecialDays,
  type ProfilePart,
} from "@/modules/cafes/domain";
import { getCafeRepository } from "@/modules/cafes/server";
import { happeningStatus } from "@/modules/happenings/domain";
import { HappeningEditor } from "@/modules/happenings";
import { getHappeningRepository } from "@/modules/happenings/server";
import { CafeJournal } from "@/modules/journal";
import { getVisitRepository } from "@/modules/journal/server";
import { MenuEditor, MenuImporter } from "@/modules/menu";
import { getMenuRepository } from "@/modules/menu/server";
import { PhotoManager } from "@/modules/photos";
import { QrSign } from "@/modules/posts";
import { MAX_CAFE_PHOTOS } from "@/modules/photos/domain";
import { getPhotoRepository } from "@/modules/photos/server";
import { PlanPicker } from "@/modules/plans";
import { includes, planOf } from "@/modules/plans/domain";
import { getPlanRepository } from "@/modules/plans/server";
import { StatsPanel } from "@/modules/stats";
import { summarizeStats } from "@/modules/stats/domain";
import { loadStats } from "@/modules/stats/server";
import { CafeTeamEditor } from "@/modules/users";
import { CafeManagersLink, getCafeRole, getUserRepository } from "@/modules/users/server";
import { APP_TIME_ZONE, JOURNAL_HOME } from "@/shared/lib/config";
import { loadOrError, RepositoryError } from "@/shared/lib/errors";
import { formatRelativeDays } from "@/shared/lib/datetime";
import { BackLink } from "@/shared/ui/back-link";
import { LoadError } from "@/shared/ui/load-error";
import { NamedIcon } from "@/shared/ui/named-icon";
import { PageShell, Section } from "@/shared/ui/page-shell";
import { PanelLink } from "@/shared/ui/panel-link";
import { SheetFlow } from "@/shared/ui/sheet-flow";
import { SheetRow } from "@/shared/ui/sheet-row";
import { NotifyFromUrl, ToastProvider } from "@/shared/ui/toast";

export const metadata: Metadata = { title: "Ficha de cafetería" };

const PRICE = ["", "$", "$$", "$$$", "$$$$"];
/** Las primeras palabras, para el resumen de un renglón. */
const excerpt = (text: string | null) => (text && text.length > 80 ? `${text.slice(0, 80).trimEnd()}...` : text);
const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

export default function EditCafePage({ params, searchParams }: PageProps<"/diario/cafeterias/[id]">) {
  return (
    <Suspense
      fallback={
        <PageShell title="Cargando..." back={{ href: JOURNAL_HOME, label: "Mi diario" }}>
          <div aria-hidden className="h-28 animate-pulse rounded-3xl bg-leaf" />
        </PageShell>
      }
    >
      <CafeEditor params={params} searchParams={searchParams} />
    </Suspense>
  );
}

/**
 * Ficha viva: cómo se verá en el directorio, cuánto le falta y un renglón por cada parte.
 * Cada renglón resume lo capturado, dice qué le falta y abre su editor en una hoja.
 * `?falta=horario` (desde la lista filtrada) abre esa hoja al llegar y regresa a la misma lista.
 * La usan el administrador y los encargados de la cafetería; estos no ven lo que es del administrador.
 */
async function CafeEditor({ params, searchParams }: PageProps<"/diario/cafeterias/[id]">) {
  const [{ id }, { falta }] = await Promise.all([params, searchParams]);
  if (!z.uuid().safeParse(id).success) notFound();

  const permission = await loadOrError(() => getCafeRole(id));
  if (permission.error === null && !permission.data) redirect(JOURNAL_HOME);
  const admin = permission.data === "admin";
  const wanted = PROFILE_GAPS.find((g) => g.key === falta);
  const back = admin ? { href: `/diario/cafeterias${wanted ? `?falta=${wanted.key}` : ""}`, label: "Mis cafeterías" } : { href: JOURNAL_HOME, label: "Mi diario" };

  const now = toLocalMoment(new Date(), APP_TIME_ZONE);
  const today = now.date;
  const result = await loadOrError(async () => {
    if (permission.error !== null) throw new RepositoryError(permission.error);
    const cafes = await getCafeRepository();
    const menu = await getMenuRepository();
    const photos = await getPhotoRepository();
    const visits = await getVisitRepository();
    const happenings = await getHappeningRepository();
    const styles = await getStyleRepository();
    const plans = await getPlanRepository();
    const users = await getUserRepository();
    return Promise.all([
      cafes.getById(id),
      cafes.listAttributeDefinitions(),
      cafes.listSchedules(),
      menu.listCategories(),
      menu.listByCafe(id),
      photos.listForOwner("cafe", id),
      visits.listByCafe(id),
      happenings.listByCafe(id),
      happenings.listKinds(),
      styles.getByCafe(id),
      plans.load(id),
      loadStats(id, today),
      admin ? [] : users.listTeam(id),
    ]);
  });
  if (result.error !== null) {
    return (
      <PageShell title="Ficha de cafetería" back={back}>
        <LoadError message={result.error} />
      </PageShell>
    );
  }
  const [cafe, definitions, schedules, categories, items, cafePhotos, cafeVisits, cafeHappenings, happeningKinds, savedStyle, plans, dailyStats, team] = result.data;
  if (!cafe) notFound();

  const markedAttributes = definitions.filter((d) => isMarked(cafe.attributes[d.key]));
  const progress = profileProgress({
    ...cafe,
    hoursCount: cafe.hours.length,
    attributesCount: markedAttributes.length,
    menuCount: items.length,
    photosCount: cafePhotos.length,
  });
  const schedule = describeSchedule(cafe.hours);
  const specialDays = upcomingSpecialDays(cafe.specialDays, now.date);
  const contact = [cafe.instagram ? `@${cafe.instagram}` : null, cafe.phone, cafe.website?.replace(/^https?:\/\/(www\.)?/, "")].filter(Boolean);
  const basicsSummary = [
    cafe.priceLevel ? PRICE[cafe.priceLevel] : null,
    cafe.status === "active" ? null : CAFE_STATUS_LABELS[cafe.status],
    excerpt(cafe.description),
  ].filter(Boolean).join(" · ");
  /** Lo que comparten los renglones que cuentan para el avance. */
  const info = (part: ProfilePart) => {
    // Una parte de un solo dato no repite su nombre: "Horario", "Sin capturar".
    const single = PROFILE_GAPS.filter((g) => g.part === part).length === 1;
    const missing = describeGaps(gapsOf(part, progress.gaps));
    const gap = missing && single ? "Sin capturar" : missing;
    return { id: part, gap, state: gap ? "neutral" : "done" } as const;
  };
  const seasonal = items.filter((i) => i.availableFrom || i.availableUntil).length;
  const currentHappenings = cafeHappenings.filter((h) => happeningStatus(h, now) !== null);
  // Se pueden destacar las mismas que la ficha pública muestra.
  const highlightOptions = markedAttributes
    .filter((d) => d.isFilterable)
    .map((d) => ({ key: d.key, icon: d.icon, label: d.type === "boolean" ? d.label : `${d.label}: ${String(cafe.attributes[d.key])}` }));
  const plan = planOf(plans, cafe.id);
  const shownStyle = limitToPlan({ ...savedStyle.style, logoUrl: savedStyle.logoUrl }, plan);
  const styleSummary = [
    shownStyle.logoUrl ? "Con logotipo" : "Sin logotipo",
    CAFE_COLORS.find((c) => c.key === shownStyle.color)?.label,
    shownStyle.tagline ? `«${shownStyle.tagline}»` : null,
  ].filter(Boolean).join(" · ");
  const stats = dailyStats && (admin || includes(plan, "stats")) ? summarizeStats(dailyStats, today) : null;
  const lastVisit = cafeVisits.map((v) => v.visitedAt).sort().at(-1);

  return (
    <ToastProvider>
      <NotifyFromUrl param="nueva" message="Listo. Ahora llena lo que sepas" />
      <PageShell
        title={cafe.name}
        eyebrow={[cafe.neighborhood, cafe.city].filter(Boolean).join(" · ") || "Ficha de cafetería"}
        back={<BackLink href={back.href} label={back.label} />}
        aside={admin ? <PublishSwitch cafeId={cafe.id} isPublished={cafe.isPublished} /> : null}
      >
        <SheetFlow initialId={wanted && progress.gaps.includes(wanted.key) ? wanted.part : null}>
          <CafePreviewCard
            name={cafe.name}
            neighborhood={cafe.neighborhood}
            priceLevel={cafe.priceLevel}
            status={cafe.status}
            hours={cafe.hours}
            specialDays={cafe.specialDays}
            photoUrl={cafePhotos[0]?.url ?? null}
            now={now}
          />
          {cafe.isPublished ? (
            <Link href={`/c/${cafe.slug}`} className="-mt-2 self-start font-bold text-forest underline">
              Ver ficha pública
            </Link>
          ) : admin ? null : (
            <p className="-mt-2 text-sm text-forest">Todavía no aparece en el directorio. Llena tu ficha y la publicamos.</p>
          )}
          <ProfileProgressCard progress={progress} />

          <Section title="Información">
            <SheetRow title="Ubicación" summary={[cafe.address, cafe.neighborhood].filter(Boolean).join(", ")} {...info("ubicacion")}>
              <CafeLocationForm cafe={cafe} />
            </SheetRow>
            <SheetRow title="Horario" summary={schedule.join(" · ")} {...info("horario")}>
              <HoursEditor cafeId={cafe.id} initial={cafe.hours} copySources={admin ? schedules : []} />
            </SheetRow>
            <SheetRow
              title="Días especiales"
              summary={
                specialDays.length
                  ? specialDays.map((d) => `${specialDayLabel(d.date, now.date)}: ${describeSpecialDay(d)}`).join(" · ")
                  : "Festivos y días que cierra o cambia de horario"
              }
            >
              <SpecialDaysEditor cafeId={cafe.id} initial={specialDays} hours={cafe.hours} today={now.date} />
            </SheetRow>
            <SheetRow title="Fotos" summary={cafePhotos.length ? plural(cafePhotos.length, "foto", "fotos") : null} {...info("fotos")}>
              <PhotoManager ownerType="cafe" ownerId={cafe.id} photos={cafePhotos} max={admin ? undefined : MAX_CAFE_PHOTOS} />
            </SheetRow>
            <SheetRow
              title="Menú"
              {...info("menu")}
              summary={items.length ? `${plural(items.length, "producto", "productos")}${seasonal ? ` · ${seasonal} de temporada` : ""}` : null}
            >
              <MenuEditor cafeId={cafe.id} categories={categories} items={items} />
              {admin ? (
                <details className="rounded-2xl bg-card p-4 shadow-soft">
                  <summary className="cursor-pointer font-extrabold text-forest">Importar menú (JSON)</summary>
                  <div className="mt-3">
                    <MenuImporter cafeId={cafe.id} categories={categories} items={items} />
                  </div>
                </details>
              ) : null}
            </SheetRow>
            <SheetRow
              title="Datos básicos"
              summary={basicsSummary}
              {...info("basicos")}
            >
              <CafeBasicsForm cafe={cafe} />
            </SheetRow>
            <SheetRow title="Contacto" summary={contact.join(" · ")} {...info("contacto")}>
              <CafeContactForm cafe={cafe} />
            </SheetRow>
            <SheetRow
              title="Características"
              {...info("caracteristicas")}
              summary={
                markedAttributes.length ? (
                  <span className="mt-1 flex flex-wrap gap-1.5">
                    {markedAttributes.slice(0, 4).map((d) => (
                      <span key={d.key} className="inline-flex items-center gap-1 rounded-full bg-leaf px-2.5 py-0.5 text-xs font-bold text-ink">
                        <NamedIcon icon={d.icon} size={14} />
                        {d.type === "boolean" ? d.label : String(cafe.attributes[d.key])}
                      </span>
                    ))}
                    {markedAttributes.length > 4 ? (
                      <span className="rounded-full bg-leaf px-2.5 py-0.5 text-xs font-bold text-ink">+{markedAttributes.length - 4}</span>
                    ) : null}
                  </span>
                ) : null
              }
            >
              <AttributePicker cafeId={cafe.id} definitions={definitions} initial={cafe.attributes} />
            </SheetRow>
          </Section>
          <Section title="Para anunciar">
            <SheetRow
              title="Eventos y promos"
              summary={
                currentHappenings.length
                  ? `${plural(currentHappenings.length, "vigente", "vigentes")}: ${currentHappenings.map((h) => h.title).join(", ")}`
                  : "Una promo, un evento o algo de temporada"
              }
            >
              <HappeningEditor cafeId={cafe.id} items={cafeHappenings} kinds={happeningKinds} now={now} />
            </SheetRow>
            {admin ? (
              <PanelLink href={`/diario/admin/posts?cafe=${cafe.id}`} title="Instagram" summary="Crea un carrusel o una historia con esta ficha" />
            ) : null}
            {!admin && includes(plan, "branded_posts") ? (
              <PanelLink href={`/diario/cafeterias/${cafe.id}/posts`} title="Instagram" summary="Crea posts e historias con tu logotipo y tu color" />
            ) : null}
          </Section>
          <Section title={admin ? "Su página" : "Tu página"}>
            <SheetRow title="Estilo de la ficha" summary={styleSummary}>
              <StyleEditor cafeId={cafe.id} name={cafe.name} coverUrl={cafePhotos[0]?.url ?? null} options={highlightOptions} saved={savedStyle} plan={plan} />
            </SheetRow>
            {includes(plan, "custom_page") ? (
              <SheetRow
                title="Página personalizada"
                summary={`Plantilla ${PAGE_TEMPLATES.find((t) => t.key === savedStyle.style.page.template)?.label} · ${plural(savedStyle.style.page.blocks.length, "bloque", "bloques")}`}
              >
                <PageEditor cafeId={cafe.id} name={cafe.name} coverUrl={cafePhotos[0]?.url ?? null} saved={savedStyle} />
              </SheetRow>
            ) : null}
            {cafe.isPublished ? (
              <SheetRow title="Código QR" summary="Un letrero para imprimir que abre la ficha">
                <QrSign name={cafe.name} slug={cafe.slug} />
              </SheetRow>
            ) : null}
          </Section>
          <Section title="Clientes y visitas">
            <PanelLink
              href={`/diario/cafeterias/${cafe.id}/cliente-frecuente`}
              title="Cliente frecuente"
              summary="Su tarjeta, los sellos y los premios"
            />
            {stats ? (
              <SheetRow
                title="Estadísticas"
                summary={`${plural(stats.totals.view.current, "visita", "visitas")} a la ficha en 30 días · ${stats.totals.directions.current} en «Cómo llegar»`}
              >
                <StatsPanel summary={stats} />
              </SheetRow>
            ) : null}
            {admin ? (
              <SheetRow
                title="Mis visitas"
                summary={
                  cafeVisits.length
                    ? `${plural(cafeVisits.length, "visita", "visitas")}${lastVisit ? ` · la última ${formatRelativeDays(lastVisit, now.date, APP_TIME_ZONE)}` : ""}`
                    : "Aún no la visitas"
                }
              >
                <CafeJournal cafeId={cafe.id} visits={cafeVisits} />
              </SheetRow>
            ) : null}
          </Section>
          {admin ? (
            <Section title="Administración">
              <Suspense fallback={null}>
                <CafeManagersLink cafeId={cafe.id} />
              </Suspense>
              {plans && plans.plans.length > 1 ? (
                <section className="flex flex-col gap-2 rounded-3xl bg-card p-4 shadow-soft">
                  <PlanPicker cafeId={cafe.id} plans={plans.plans} current={plan.key} />
                  <Link href="/diario/admin/niveles" className="inline-flex min-h-11 items-center self-start text-sm font-extrabold text-forest underline">
                    Ver qué incluye cada nivel
                  </Link>
                </section>
              ) : null}
            </Section>
          ) : null}
          {team.length > 0 ? (
            <Section title="Tu equipo">
              <SheetRow title="Equipo" summary={team.length === 1 ? "Agrega a quien te ayude con la ficha" : `${team.length} personas editan esta ficha`}>
                <CafeTeamEditor cafeId={cafe.id} team={team} />
              </SheetRow>
            </Section>
          ) : null}
        </SheetFlow>
      </PageShell>
    </ToastProvider>
  );
}
