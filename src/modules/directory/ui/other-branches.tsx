import type { LocalMoment } from "@/modules/cafes/domain";
import { ChevronIcon } from "@/shared/ui/icons";
import { Card } from "@/shared/ui/page-shell";
import { distanceKm, formatDistance } from "../domain/geo";
import { describeOpenState } from "../domain/status";
import type { DirectoryCafe } from "../domain/types";
import { CafeLink } from "./cafe-link";
import { SectionTitle } from "./section-title";

/** Las demás sucursales de la misma marca, de la más cercana a esta a la más lejana. */
export function OtherBranches({ cafe, branches, now }: { cafe: DirectoryCafe; branches: DirectoryCafe[]; now: LocalMoment }) {
  if (branches.length === 0) return null;
  return (
    <Card>
      <SectionTitle>{branches.length === 1 ? "Otra sucursal" : "Otras sucursales"}</SectionTitle>
      <ul className="-mx-2.5 -mb-2 flex flex-col">
        {branches.map((branch) => (
          <li key={branch.id}>
            <CafeLink cafe={branch} className="flex min-h-14 items-center gap-3 rounded-2xl px-2.5 py-2 text-ink">
              <span className="min-w-0 flex-1">
                <span className="block font-extrabold wrap-anywhere">{branch.neighborhood ?? branch.name}</span>
                <span className="block text-sm wrap-anywhere">
                  {[branch.address, `a ${formatDistance(distanceKm(cafe, branch))} de esta`].filter(Boolean).join(" · ")}
                </span>
                <span className="block text-sm font-bold text-forest">{describeOpenState(branch, now)}</span>
              </span>
              <ChevronIcon size={20} className="shrink-0 text-forest" />
            </CafeLink>
          </li>
        ))}
      </ul>
    </Card>
  );
}
