"use client";

import { useEffect } from "react";
import type { LocalMoment } from "@/modules/cafes/domain";
import { trackSearch } from "@/modules/stats";
import { toCountableSearch } from "@/modules/stats/domain";
import type { FilterSpec } from "../domain/filters";
import { isEmptySearch } from "../domain/query";
import type { DirectoryCafe } from "../domain/types";

/** Lo que se espera sin teclear para dar por terminada una búsqueda, y no contar "cha" antes de "chai". */
const TYPING_PAUSE_MS = 1500;

/** Cuenta, sin saber de quién son, los filtros que se usan y los textos que ninguna cafetería tiene. */
export function useTrackSearch({ cafes, text, activeFilters, now }: { cafes: DirectoryCafe[]; text: string; activeFilters: FilterSpec[]; now: LocalMoment }) {
  useEffect(() => {
    for (const filter of activeFilters) trackSearch("filter", filter.id);
  }, [activeFilters]);

  const term = toCountableSearch(text);
  const missing = term !== null && isEmptySearch(cafes, term, now) ? term : null;
  useEffect(() => {
    if (missing === null) return;
    const id = setTimeout(() => trackSearch("empty", missing), TYPING_PAUSE_MS);
    return () => clearTimeout(id);
  }, [missing]);
}
