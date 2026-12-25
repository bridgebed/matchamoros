import "server-only";
import { APP_TIME_ZONE } from "@/shared/lib/config";
import { newAwards, passportBadges, toBadgeView, type BadgeView } from "../domain/badges";
import { dateVisit, localDay, type BadgeVisit } from "../domain/visits";
import { getBadgeRepository } from "./index";

/**
 * Las insignias de quien tiene la sesión. Guarda las que acaba de cumplir, para que las conserve
 * aunque después cambie la regla o borre la visita; repetirlo no hace nada.
 * `won` son las que se ganaron con `newVisitId`. Devuelve `null` si falta la migración.
 */
export async function loadMyBadges(
  visits: readonly BadgeVisit[],
  now: Date,
  newVisitId?: string,
): Promise<{ badges: BadgeView[]; won: BadgeView[] } | null> {
  const repository = await getBadgeRepository();
  const all = await repository.list();
  if (!all) return null;
  const saved = await repository.listAwards();
  const today = localDay(now.toISOString(), APP_TIME_ZONE);
  const dated = visits.map((v) => dateVisit(v, APP_TIME_ZONE));
  const fresh = newAwards(all, saved, dated, today, newVisitId);
  if (fresh.length > 0) {
    try {
      await repository.addAwards(fresh);
    } catch (error) {
      // Se vuelve a intentar la próxima vez que abra el diario.
      console.error(error);
    }
  }
  const awards = [...saved, ...fresh];
  return {
    badges: passportBadges(all, awards, dated, today),
    won: newVisitId
      ? all.flatMap((b) => {
          const award = awards.find((a) => a.badgeId === b.id && a.visitId === newVisitId);
          return award ? toBadgeView(b, b.rule.goal, award.earnedOn) : [];
        })
      : [],
  };
}
