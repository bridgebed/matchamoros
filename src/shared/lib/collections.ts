/** Agrupa conservando el orden de aparición (compatible con Safari viejo). */
export function groupBy<T>(items: readonly T[], key: (item: T) => string): [string, T[]][] {
  const groups = new Map<string, T[]>();
  for (const item of items) {
    const k = key(item);
    const list = groups.get(k);
    if (list) list.push(item);
    else groups.set(k, [item]);
  }
  return [...groups.entries()];
}

/** Intercambia `key` con su vecino dentro de `siblings`, sin mover lo demás. */
export function moveKey<K extends string>(order: readonly K[], siblings: readonly K[], key: K, step: -1 | 1): K[] {
  const inOrder = order.filter((k) => siblings.includes(k));
  const neighbor = inOrder[inOrder.indexOf(key) + step];
  if (!inOrder.includes(key) || neighbor === undefined) return [...order];
  return order.map((k) => (k === key ? neighbor : k === neighbor ? key : k));
}
