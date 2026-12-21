const formatter = new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN", maximumFractionDigits: 0 });

/** "$65" */
export const formatMxn = (amount: number) => formatter.format(amount);
