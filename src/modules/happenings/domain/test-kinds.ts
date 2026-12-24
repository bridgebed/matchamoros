import type { HappeningKind } from "./schemas";

/** Los tipos de fábrica, para las pruebas. Los de verdad viven en `happening_kinds`. */
const base = { hint: null, icon: null };
export const EVENTO: HappeningKind = { ...base, key: "evento", label: "Evento", color: "event", defaultWhen: "day", hook: "¡Lánzate!" };
export const PROMO: HappeningKind = { ...base, key: "promo", label: "Promo", color: "promo", defaultWhen: "always", hook: "¡Sí hay!" };
export const TEMPORADA: HappeningKind = { ...base, key: "temporada", label: "De temporada", color: "season", defaultWhen: "range", hook: "¡Ya llegó!" };
