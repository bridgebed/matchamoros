/** Grupos de características conocidos. Uno nuevo se muestra con el nombre que se guardó. */
export const ATTRIBUTE_GROUP_LABELS: Record<string, string> = {
  amenidades: "Para quedarse",
  ambiente: "Ambiente",
  pago: "Pagar",
  servicio: "Servicio",
};

export const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export const attributeGroupLabel = (group: string) => ATTRIBUTE_GROUP_LABELS[group] ?? capitalize(group);
