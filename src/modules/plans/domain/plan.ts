/**
 * Lo que un nivel puede incluir; qué nivel incluye qué vive en la base y se cambia en
 * Administración > Niveles. Se revisa con `includes` (o `cafe_has_feature` en SQL).
 * `soon`: aún no existe en la app, así que no lleva interruptor; quítalo al terminarlo.
 */
const FEATURES = [
  { key: "logo", label: "Logotipo", group: "style" },
  { key: "color", label: "Color propio", group: "style" },
  { key: "seal", label: "Sello", group: "style" },
  { key: "tagline", label: "Frase corta", group: "style" },
  { key: "highlights", label: "Lo mejor de aquí", group: "style" },
  { key: "loyalty", label: "Tarjeta de cliente frecuente", group: "loyalty", soon: true },
  { key: "stats", label: "Estadísticas de su ficha", group: "tools", soon: true },
  { key: "branded_posts", label: "Posts e historias con su marca", group: "tools", soon: true },
  { key: "promo_priority", label: "Prioridad en promociones", group: "promos" },
  { key: "custom_page", label: "Página personalizada", group: "page", soon: true },
  { key: "loyalty_campaigns", label: "Varios premios y campañas", group: "loyalty", soon: true },
  { key: "team", label: "Varias personas o sucursales", group: "tools", soon: true },
] as const;
export type PlanFeature = (typeof FEATURES)[number]["key"];
export const PLAN_FEATURES: readonly { key: PlanFeature; label: string; group: string; soon?: boolean }[] = FEATURES;

export interface Plan {
  key: string;
  label: string;
  /** Puede traer claves que esta versión de la app no conoce: se conservan. */
  features: string[];
}

export interface PlanCatalog {
  /** En orden; el primero es el de las cafeterías sin nivel asignado. */
  plans: Plan[];
  /** Nivel asignado, por id de cafetería. */
  assigned: Map<string, string>;
}

/** Sin niveles en la base (migración pendiente) no se limita nada. */
export const UNLIMITED: Plan = { key: "", label: "", features: PLAN_FEATURES.map((f) => f.key) };

export function planOf(catalog: PlanCatalog | null, cafeId: string): Plan {
  if (!catalog) return UNLIMITED;
  const key = catalog.assigned.get(cafeId);
  return catalog.plans.find((p) => p.key === key) ?? catalog.plans[0] ?? UNLIMITED;
}

export const includes = (plan: Pick<Plan, "features">, feature: PlanFeature) => plan.features.includes(feature);

/** Sus promos salen primero y con la etiqueta "Destacado". Sin niveles en la base no se destaca a nadie. */
export const isFeatured = (catalog: PlanCatalog | null, cafeId: string) =>
  catalog !== null && includes(planOf(catalog, cafeId), "promo_priority");

export const withFeature = (features: readonly string[], feature: PlanFeature, on: boolean) =>
  on ? [...new Set([...features, feature])] : features.filter((f) => f !== feature);
