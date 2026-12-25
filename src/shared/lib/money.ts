const formatter = (digits: number) =>
  new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN", minimumFractionDigits: digits, maximumFractionDigits: digits });
const whole = formatter(0);
const withCents = formatter(2);

/** "$65" o, si lleva centavos, "$45.50" */
export const formatMxn = (amount: number) => (Number.isInteger(amount) ? whole : withCents).format(amount);

/** Nivel de precio de una cafetería (1 a 4) → "$" a "$$$$"; `null` si no se sabe. */
export const priceLevelLabel = (level: number | null) => (level ? "$".repeat(level) : null);
