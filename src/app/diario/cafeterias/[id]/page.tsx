import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { z } from "zod";
import { BranchCopier, BranchEditor } from "@/modules/brands";
import { describeBranches } from "@/modules/brands/domain";
import { PageEditor, StyleEditor } from "@/modules/cafe-style";
import { describePage, describeStyle, limitToPlan } from "@/modules/cafe-style/domain";
import {
  AttributeChips,
  AttributePicker,
  BackToProfile,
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
  EDIT_SHEETS,
  isMarked,
  partStatus,
  PROFILE_GAPS,
  profileProgress,
  summarizeCafe,
  toLocalMoment,
  upcomingSpecialDays,
  type ProfilePart,
} from "@/modules/cafes/domain";
import { describeCurrent } from "@/modules/happenings/domain";
import { HappeningEditor } from "@/modules/happenings";
import { CafeJournal, describeVisits } from "@/modules/journal";
import { MenuEditor, MenuImporter } from "@/modules/menu";
import { describeMenu } from "@/modules/menu/domain";
import { PhotoManager } from "@/modules/photos";
import { QrSign } from "@/modules/posts";
import { MAX_CAFE_PHOTOS } from "@/modules/photos/domain";
import { PlanPicker } from "@/modules/plans";
import { includes, planOf } from "@/modules/plans/domain";
import { StatsPanel } from "@/modules/stats";
import { describeStats, summarizeStats } from "@/modules/stats/domain";
import { CafeTeamEditor } from "@/modules/users";
import { CafeManagersLink, getCafeRole } from "@/modules/users/server";
import { APP_TIME_ZONE, JOURNAL_HOME } from "@/shared/lib/config";
import { loadOrError, RepositoryError } from "@/shared/lib/errors";
import { plural } from "@/shared/lib/text";
import { AppLink } from "@/shared/ui/app-link";
import { BackLink } from "@/shared/ui/back-link";
import { LoadError } from "@/shared/ui/load-error";
import { PageShell, Section } from "@/shared/ui/page-shell";
import { PanelLink } from "@/shared/ui/panel-link";
import { SheetFlow } from "@/shared/ui/sheet-flow";
import { SheetRow } from "@/shared/ui/sheet-row";
import { NotifyFromUrl, ToastProvider } from "@/shared/ui/toast";
import { Skeleton } from "@/shared/ui/skeleton";
import { loadCafeForEditing } from "./load-cafe";

export const metadata: Metadata = { title: "Ficha de cafetería" };

export default function EditCafePage({ params, searchParams }: PageProps<"/diario/cafeterias/[id]">) {
  return (
    <Suspense
      fallback={
        <PageShell title="Cargando..." back={{ href: JOURNAL_HOME, label: "Mi diario" }}>
          <Skeleton className="h-28" />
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
 * `?abre=horario` abre la hoja de esa parte aunque no le falte nada.
 * `?desde=estadisticas` regresa a las estadísticas del panel y, si no se pidió otra hoja, abre las suyas;
 * `?desde=sugerencias`, a las sugerencias, y `?desde=ficha`, a la ficha pública. Arma estos enlaces con `editCafeHref`.
 * La usan el administrador y los encargados de la cafetería; estos no ven lo que es del administrador.
 */
async function CafeEditor({ params, searchParams }: PageProps<"/diario/cafeterias/[id]">) {
  const [{ id }, { falta, abre, desde }] = await Promise.all([params, searchParams]);
  if (!z.uuid().safeParse(id).success) notFound();

  const permission = await loadOrError(() => getCafeRole(id));
  if (permission.error === null && !permission.data) redirect(JOURNAL_HOME);
  const admin = permission.data === "admin";
  const wanted = PROFILE_GAPS.find((g) => g.key === falta);
  const fromStats = admin && desde === "estadisticas";
  const part = EDIT_SHEETS.find((s) => s === abre);
  const back = !admin
    ? { href: JOURNAL_HOME, label: "Mi diario" }
    : fromStats
      ? { href: "/diario/admin/estadisticas", label: "Estadísticas" }
      : desde === "sugerencias"
        ? { href: "/diario/admin/sugerencias", label: "Sugerencias" }
        : { href: `/diario/cafeterias${wanted ? `?falta=${wanted.key}` : ""}`, label: "Mis cafeterías" };

  const now = toLocalMoment(new Date(), APP_TIME_ZONE);
  const today = now.date;
  const result = await loadOrError(async () => {
    if (permission.error !== null) throw new RepositoryError(permission.error);
    return loadCafeForEditing(id, { admin, today });
  });
  if (result.error !== null) {
    return (
      <PageShell title="Ficha de cafetería" back={back}>
        <LoadError message={result.error} />
      </PageShell>
    );
  }
  const { cafe, definitions, schedules, categories, items, photos, visits, happenings, happeningKinds, savedStyle, plans, dailyStats, team, branches } = result.data;
  if (!cafe) notFound();

  const markedAttributes = definitions.filter((d) => isMarked(cafe.attributes[d.key]));
  const progress = profileProgress({
    ...cafe,
    hoursCount: cafe.hours.length,
    attributesCount: markedAttributes.length,
    menuCount: items.length,
    photosCount: photos.length,
  });
  const openFirst = wanted ? (progress.gaps.includes(wanted.key) ? wanted.part : null) : (part ?? (fromStats ? "estadisticas" : null));
  const summary = summarizeCafe(cafe, today);
  /** Lo que comparten los renglones que cuentan para el avance. */
  const info = (part: ProfilePart) => ({ id: part, ...partStatus(part, progress.gaps) });
  // Se pueden destacar las mismas que la ficha pública muestra.
  const highlightOptions = markedAttributes
    .filter((d) => d.isFilterable)
    .map((d) => ({ key: d.key, icon: d.icon, label: d.type === "boolean" ? d.label : `${d.label}: ${String(cafe.attributes[d.key])}` }));
  // Si ya no está publicada, no hay ficha pública a dónde regresar.
  const fromProfile = desde === "ficha" && cafe.isPublished;
  const plan = planOf(plans, cafe.id);
  const shownStyle = limitToPlan({ ...savedStyle.style, logoUrl: savedStyle.logoUrl }, plan);
  const stats = dailyStats && (admin || includes(plan, "stats")) ? summarizeStats(dailyStats, today) : null;

  return (
    <ToastProvider>
      <NotifyFromUrl param="nueva" message="Listo. Ahora llena lo que sepas" />
      <PageShell
        title={cafe.name}
        eyebrow={[cafe.neighborhood, cafe.city].filter(Boolean).join(" · ") || "Ficha de cafetería"}
        back={fromProfile ? <BackToProfile slug={cafe.slug} /> : <BackLink href={back.href} label={back.label} />}
        aside={admin ? <PublishSwitch cafeId={cafe.id} isPublished={cafe.isPublished} /> : null}
      >
        <SheetFlow initialId={openFirst}>
          <CafePreviewCard
            name={cafe.name}
            neighborhood={cafe.neighborhood}
            priceLevel={cafe.priceLevel}
            status={cafe.status}
            hours={cafe.hours}
            specialDays={cafe.specialDays}
            photoUrl={photos[0]?.url ?? null}
            now={now}
          />
          {cafe.isPublished ? fromProfile ? null : (
            <AppLink href={`/c/${cafe.slug}`} className="-mt-2 self-start font-bold text-forest underline">
              Ver ficha pública
            </AppLink>
          ) : admin ? null : (
            <p className="-mt-2 text-sm text-forest">Todavía no aparece en el directorio. Llena tu ficha y la publicamos.</p>
          )}
          <ProfileProgressCard progress={progress} />

          <Section title="Información">
            <SheetRow title="Ubicación" summary={summary.location} {...info("ubicacion")}>
              <CafeLocationForm cafe={cafe} />
            </SheetRow>
            <SheetRow title="Horario" summary={summary.schedule} {...info("horario")}>
              <HoursEditor cafeId={cafe.id} initial={cafe.hours} copySources={admin ? schedules : []} />
            </SheetRow>
            <SheetRow id="dias-especiales" title="Días especiales" summary={summary.specialDays || "Festivos y días que cierra o cambia de horario"}>
              <SpecialDaysEditor cafeId={cafe.id} initial={upcomingSpecialDays(cafe.specialDays, today)} hours={cafe.hours} today={today} />
            </SheetRow>
            <SheetRow title="Fotos" summary={photos.length ? plural(photos.length, "foto", "fotos") : null} {...info("fotos")}>
              <PhotoManager ownerType="cafe" ownerId={cafe.id} photos={photos} max={admin ? undefined : MAX_CAFE_PHOTOS} />
            </SheetRow>
            <SheetRow title="Menú" summary={describeMenu(items)} {...info("menu")}>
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
            <SheetRow title="Datos básicos" summary={summary.basics} {...info("basicos")}>
              <CafeBasicsForm cafe={cafe} />
            </SheetRow>
            <SheetRow title="Contacto" summary={summary.contact} {...info("contacto")}>
              <CafeContactForm cafe={cafe} />
            </SheetRow>
            <SheetRow
              title="Características"
              summary={markedAttributes.length ? <AttributeChips marked={markedAttributes} values={cafe.attributes} /> : null}
              {...info("caracteristicas")}
            >
              <AttributePicker cafeId={cafe.id} definitions={definitions} initial={cafe.attributes} />
            </SheetRow>
          </Section>
          <Section title="Para anunciar">
            <SheetRow id="eventos" title="Eventos y promos" summary={describeCurrent(happenings, now) ?? "Una promo, un evento o algo de temporada"}>
              <HappeningEditor cafeId={cafe.id} items={happenings} kinds={happeningKinds} now={now} />
            </SheetRow>
            {admin ? (
              <PanelLink href={`/diario/admin/posts?cafe=${cafe.id}`} title="Instagram" summary="Crea un carrusel o una historia con esta ficha" />
            ) : null}
            {!admin && includes(plan, "branded_posts") ? (
              <PanelLink href={`/diario/cafeterias/${cafe.id}/posts`} title="Instagram" summary="Crea posts e historias con tu logotipo y tu color" />
            ) : null}
          </Section>
          <Section title={admin ? "Su página" : "Tu página"}>
            <SheetRow title="Estilo de la ficha" summary={describeStyle(shownStyle)}>
              <StyleEditor cafeId={cafe.id} name={cafe.name} coverUrl={photos[0]?.url ?? null} options={highlightOptions} saved={savedStyle} plan={plan} />
            </SheetRow>
            {includes(plan, "custom_page") ? (
              <SheetRow title="Página personalizada" summary={describePage(savedStyle.style.page)}>
                <PageEditor cafeId={cafe.id} name={cafe.name} coverUrl={photos[0]?.url ?? null} saved={savedStyle} />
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
              <SheetRow id="estadisticas" title="Estadísticas" summary={describeStats(stats)}>
                <StatsPanel summary={stats} />
              </SheetRow>
            ) : null}
            {admin ? (
              <SheetRow title="Mis visitas" summary={describeVisits(visits, today) ?? "Aún no la visitas"}>
                <CafeJournal cafeId={cafe.id} visits={visits} />
              </SheetRow>
            ) : null}
          </Section>
          {admin ? (
            <Section title="Administración">
              <Suspense fallback={null}>
                <CafeManagersLink cafeId={cafe.id} />
              </Suspense>
              {branches ? (
                <SheetRow title="Sucursales" summary={describeBranches(branches)}>
                  <BranchEditor cafe={cafe} options={branches} />
                </SheetRow>
              ) : null}
              {branches && branches.branches.length > 0 ? (
                <SheetRow title="Copiar de otra sucursal" summary="Menú, logotipo, estilo y otros datos">
                  <BranchCopier cafeId={cafe.id} branches={branches.branches} />
                </SheetRow>
              ) : null}
              {plans && plans.plans.length > 1 ? (
                <section className="flex flex-col gap-2 rounded-3xl bg-card p-4 shadow-soft">
                  <PlanPicker cafeId={cafe.id} plans={plans.plans} current={plan.key} />
                  <AppLink href="/diario/admin/niveles" className="inline-flex min-h-11 items-center self-start text-sm font-extrabold text-forest underline">
                    Ver qué incluye cada nivel
                  </AppLink>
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
