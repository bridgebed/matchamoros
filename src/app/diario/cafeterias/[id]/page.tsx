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
  CafeForm,
  CafePreviewCard,
  HoursEditor,
  ProfileProgressCard,
  PublishSwitch,
  SpecialDaysEditor,
} from "@/modules/cafes";
import { describeSchedule, describeSpecialDay, profileProgress, specialDayLabel, toLocalMoment, upcomingSpecialDays } from "@/modules/cafes/domain";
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
import { PageShell } from "@/shared/ui/page-shell";
import { PanelLink } from "@/shared/ui/panel-link";
import { SheetRow } from "@/shared/ui/sheet-row";
import { NotifyFromUrl, ToastProvider } from "@/shared/ui/toast";

export const metadata: Metadata = { title: "Ficha de cafetería" };

const PRICE = ["", "$", "$$", "$$$", "$$$$"];
const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

export default function EditCafePage({ params }: PageProps<"/diario/cafeterias/[id]">) {
  return (
    <Suspense
      fallback={
        <PageShell title="Cargando..." back={{ href: JOURNAL_HOME, label: "Mi diario" }}>
          <div aria-hidden className="h-28 animate-pulse rounded-3xl bg-leaf" />
        </PageShell>
      }
    >
      <CafeEditor params={params} />
    </Suspense>
  );
}

/**
 * Ficha viva: cómo se verá en el directorio, cuánto le falta y un renglón por cada parte.
 * Cada renglón resume lo capturado y abre su editor en una hoja.
 * La usan el administrador y los encargados de la cafetería; estos no ven lo que es del administrador.
 */
async function CafeEditor({ params }: Pick<PageProps<"/diario/cafeterias/[id]">, "params">) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();

  const permission = await loadOrError(() => getCafeRole(id));
  if (permission.error === null && !permission.data) redirect(JOURNAL_HOME);
  const admin = permission.data === "admin";
  const back = admin ? { href: "/diario/cafeterias", label: "Mis cafeterías" } : { href: JOURNAL_HOME, label: "Mi diario" };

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

  const markedAttributes = definitions.filter((d) => {
    const v = cafe.attributes[d.key];
    return v !== null && v !== undefined && v !== false && v !== "";
  });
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
  const dataSummary = [cafe.address, cafe.neighborhood, cafe.priceLevel ? PRICE[cafe.priceLevel] : null, ...contact].filter(Boolean).join(" · ");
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

        {admin ? (
          <Suspense fallback={null}>
            <CafeManagersLink cafeId={cafe.id} />
          </Suspense>
        ) : null}
        {admin ? (
          <Link
            href={`/diario/admin/posts?cafe=${cafe.id}`}
            className="flex min-h-16 items-center gap-3 rounded-3xl bg-card p-4 shadow-soft"
          >
            <span className="flex-1">
              <span className="block font-extrabold">Instagram</span>
              <span className="text-sm text-forest">Carrusel o historia con los datos de esta ficha</span>
            </span>
            <span className="shrink-0 rounded-full bg-forest px-3.5 py-2 text-sm font-extrabold text-paper">Crear post</span>
          </Link>
        ) : null}

        {stats ? (
          <SheetRow
            title="Estadísticas"
            summary={`${plural(stats.totals.view.current, "visita", "visitas")} a la ficha en 30 días · ${stats.totals.directions.current} en «Cómo llegar»`}
          >
            <StatsPanel summary={stats} />
          </SheetRow>
        ) : null}
        {!admin && includes(plan, "branded_posts") ? (
          <PanelLink href={`/diario/cafeterias/${cafe.id}/posts`} title="Instagram" summary="Crea posts e historias con tu logotipo y tu color" />
        ) : null}

        <h2 className="mt-2 font-serif text-xl font-semibold">{admin ? "Lo que sabes de ella" : "Tu ficha"}</h2>

        <SheetRow
          title="Datos y contacto"
          summary={dataSummary || "Dirección, precio y cómo contactarla"}
          state={progress.missing.some((p) => p === "datos" || p === "contacto" || p === "descripcion") ? "neutral" : "done"}
        >
          <CafeForm cafe={cafe} />
        </SheetRow>

        <SheetRow
          title="Horario"
          summary={schedule.length ? schedule.join(" · ") : "Sin capturar · se necesita para «Abierto ahora»"}
          state={schedule.length ? "done" : "missing"}
          actionLabel={schedule.length ? undefined : "Agregar"}
        >
          <HoursEditor cafeId={cafe.id} initial={cafe.hours} copySources={admin ? schedules : []} />
        </SheetRow>

        <SheetRow
          title="Días especiales"
          state={specialDays.length ? "done" : "neutral"}
          actionLabel={specialDays.length ? undefined : "Agregar"}
          summary={
            specialDays.length
              ? specialDays.map((d) => `${specialDayLabel(d.date, now.date)}: ${describeSpecialDay(d)}`).join(" · ")
              : "Festivos y días que cierra o cambia de horario"
          }
        >
          <SpecialDaysEditor cafeId={cafe.id} initial={specialDays} hours={cafe.hours} today={now.date} />
        </SheetRow>

        <SheetRow
          title="Cómo es"
          state={markedAttributes.length ? "done" : "neutral"}
          actionLabel={markedAttributes.length ? undefined : "Agregar"}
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
            ) : (
              "Wifi, enchufes, terraza, ruido..."
            )
          }
        >
          <AttributePicker cafeId={cafe.id} definitions={definitions} initial={cafe.attributes} />
        </SheetRow>

        <SheetRow
          title="Menú"
          state={items.length ? "done" : "neutral"}
          actionLabel={items.length ? undefined : "Agregar"}
          summary={items.length ? `${plural(items.length, "producto", "productos")}${seasonal ? ` · ${seasonal} de temporada` : ""}` : admin ? "Captúralo a mano o impórtalo" : "Productos y precios"}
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
          title="Eventos y promos"
          actionLabel={currentHappenings.length ? undefined : "+ Agregar"}
          summary={
            currentHappenings.length
              ? `${plural(currentHappenings.length, "vigente", "vigentes")}: ${currentHappenings.map((h) => h.title).join(", ")}`
              : "Nada por ahora"
          }
        >
          <HappeningEditor cafeId={cafe.id} items={cafeHappenings} kinds={happeningKinds} now={now} />
        </SheetRow>

        <PanelLink
          href={`/diario/cafeterias/${cafe.id}/cliente-frecuente`}
          title="Cliente frecuente"
          summary="Su tarjeta, los sellos y los premios"
        />

        <section className="flex flex-col gap-3 rounded-3xl bg-card p-4 shadow-soft">
          <h3 className="text-base font-extrabold">Fotos</h3>
          <PhotoManager ownerType="cafe" ownerId={cafe.id} photos={cafePhotos} max={admin ? undefined : MAX_CAFE_PHOTOS} />
        </section>

        <SheetRow title="Estilo de la ficha" summary={styleSummary}>
          <StyleEditor cafeId={cafe.id} name={cafe.name} coverUrl={cafePhotos[0]?.url ?? null} options={highlightOptions} saved={savedStyle} plan={plan} />
        </SheetRow>

        {team.length > 0 ? (
          <SheetRow title="Equipo" summary={team.length === 1 ? "Agrega a quien te ayude con la ficha" : `${team.length} personas editan esta ficha`}>
            <CafeTeamEditor cafeId={cafe.id} team={team} />
          </SheetRow>
        ) : null}

        {includes(plan, "custom_page") ? (
          <SheetRow
            title="Página personalizada"
            summary={`Plantilla ${PAGE_TEMPLATES.find((t) => t.key === savedStyle.style.page.template)?.label} · ${plural(savedStyle.style.page.blocks.length, "bloque", "bloques")}`}
          >
            <PageEditor cafeId={cafe.id} name={cafe.name} coverUrl={cafePhotos[0]?.url ?? null} saved={savedStyle} />
          </SheetRow>
        ) : null}

        {admin && plans && plans.plans.length > 1 ? (
          <section className="flex flex-col gap-2 rounded-3xl bg-card p-4 shadow-soft">
            <PlanPicker cafeId={cafe.id} plans={plans.plans} current={plan.key} />
            <Link href="/diario/admin/niveles" className="inline-flex min-h-11 items-center self-start text-sm font-extrabold text-forest underline">
              Ver qué incluye cada nivel
            </Link>
          </section>
        ) : null}

        {cafe.isPublished ? (
          <SheetRow title="Código QR" summary="Un letrero para imprimir que abre la ficha">
            <QrSign name={cafe.name} slug={cafe.slug} />
          </SheetRow>
        ) : null}

        {admin ? (
          <SheetRow
            title="Mis visitas"
            actionLabel={cafeVisits.length ? undefined : "Registrar"}
            summary={
              cafeVisits.length
                ? `${plural(cafeVisits.length, "visita", "visitas")}${lastVisit ? ` · la última ${formatRelativeDays(lastVisit, now.date, APP_TIME_ZONE)}` : ""}`
                : "Aún no la visitas"
            }
          >
            <CafeJournal cafeId={cafe.id} visits={cafeVisits} />
          </SheetRow>
        ) : null}
      </PageShell>
    </ToastProvider>
  );
}
