import "server-only";
import { branchOptions } from "@/modules/brands/domain";
import { getBrandRepository } from "@/modules/brands/server";
import { getStyleRepository } from "@/modules/cafe-style/server";
import { getCafeRepository } from "@/modules/cafes/server";
import { getHappeningRepository } from "@/modules/happenings/server";
import { getVisitRepository } from "@/modules/journal/server";
import { getMenuRepository } from "@/modules/menu/server";
import { getPhotoRepository } from "@/modules/photos/server";
import { getPlanRepository } from "@/modules/plans/server";
import { loadStats } from "@/modules/stats/server";
import { getUserRepository } from "@/modules/users/server";

/** Todo lo que muestra la ficha para editar, en paralelo. `cafe` es `null` si no existe. */
export async function loadCafeForEditing(id: string, { admin, today }: { admin: boolean; today: string }) {
  const [cafes, menu, photoRepo, visitRepo, happeningRepo, styles, planRepo, users, brandRepo] = await Promise.all([
    getCafeRepository(),
    getMenuRepository(),
    getPhotoRepository(),
    getVisitRepository(),
    getHappeningRepository(),
    getStyleRepository(),
    getPlanRepository(),
    getUserRepository(),
    getBrandRepository(),
  ]);
  const [cafe, definitions, schedules, categories, items, photos, visits, happenings, happeningKinds, savedStyle, plans, dailyStats, team, brands, allCafes] =
    await Promise.all([
      cafes.getById(id),
      cafes.listAttributeDefinitions(),
      cafes.listSchedules(),
      menu.listCategories(),
      menu.listByCafe(id),
      photoRepo.listForOwner("cafe", id),
      visitRepo.listByCafe(id),
      happeningRepo.listByCafe(id),
      happeningRepo.listKinds(),
      styles.getByCafe(id),
      planRepo.load(id),
      loadStats(id, today),
      admin ? [] : users.listTeam(id),
      // Solo el administrador liga sucursales.
      admin ? brandRepo.load() : null,
      admin ? cafes.listForAdmin() : [],
    ]);
  // Sin la migración de marcas (`null`) no se ofrece ligar.
  const branches = cafe && brands ? branchOptions(cafe, allCafes, brands) : null;
  return { cafe, definitions, schedules, categories, items, photos, visits, happenings, happeningKinds, savedStyle, plans, dailyStats, team, branches };
}
