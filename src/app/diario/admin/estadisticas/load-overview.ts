import "server-only";
import { redirect } from "next/navigation";
import { toListItem } from "@/modules/admin/domain";
import { loadAdminCatalog } from "@/modules/admin/server";
import { toLocalMoment } from "@/modules/cafes/domain";
import { buildOverview, type StatsOverview } from "@/modules/stats/domain";
import { loadAllStats } from "@/modules/stats/server";
import { isAdmin } from "@/shared/lib/actions";
import { APP_TIME_ZONE } from "@/shared/lib/config";

/** Las cafeterías comparadas entre sí, solo para administradores. `null` si falta la migración. */
export async function loadOverview(): Promise<StatsOverview | null> {
  if (!(await isAdmin())) redirect("/diario");
  const today = toLocalMoment(new Date(), APP_TIME_ZONE).date;
  const [catalog, stats] = await Promise.all([loadAdminCatalog(), loadAllStats(today)]);
  return stats && buildOverview(catalog.map(toListItem), stats, today);
}
