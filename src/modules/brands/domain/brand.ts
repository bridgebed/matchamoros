import { normalizeInstagram, slugify } from "@/modules/cafes/domain";

/** Junta las sucursales de una misma cafetería. */
export interface Brand {
  id: string;
  name: string;
}

/** Marca de cada cafetería ligada, por id de cafetería. */
export type BrandByCafe = Map<string, Brand>;

/** Lo que se necesita de una cafetería para ligarla. */
export interface BranchCafe {
  id: string;
  name: string;
  neighborhood: string | null;
  instagram: string | null;
}

/** "LaChoco Loquera Chocolatería (Matriz)" → "LaChoco Loquera Chocolatería" */
const withoutBranch = (name: string) => name.replace(/\s*\([^)]*\)\s*$/, "").trim() || name;

/** Nombre de la marca al ligar dos sucursales: el más corto, sin lo que dice entre paréntesis al final. */
export function brandNameFor(a: string, b: string): string {
  const [first, second] = [withoutBranch(a), withoutBranch(b)];
  return second.length < first.length ? second : first;
}

/** Más corto que esto ("Café") coincidiría con cualquiera. */
const MIN_NAME = 6;

function similarName(a: string, b: string): boolean {
  const [short, long] = [slugify(withoutBranch(a)), slugify(withoutBranch(b))].sort((x, y) => x.length - y.length);
  return short === long || (short.length >= MIN_NAME && long.startsWith(`${short}-`));
}

const instagramOf = (cafe: BranchCafe) => normalizeInstagram(cafe.instagram ?? "").toLowerCase();

/** Por qué dos cafeterías podrían ser de la misma marca, o `null` si nada lo indica. */
function branchHint(cafe: BranchCafe, other: BranchCafe): string | null {
  const instagram = instagramOf(cafe);
  if (instagram && instagram === instagramOf(other)) return "Mismo Instagram";
  return similarName(cafe.name, other.name) ? "Nombre parecido" : null;
}

export interface BranchOptions {
  brand: Brand | null;
  /** Las que ya están ligadas con esta. */
  branches: BranchCafe[];
  /** Las que parecen de la misma marca. */
  suggestions: (BranchCafe & { hint: string })[];
  /** Todas las que se pueden ligar, también las sugeridas. */
  others: BranchCafe[];
}

export function branchOptions(cafe: BranchCafe, cafes: readonly BranchCafe[], brands: BrandByCafe): BranchOptions {
  const brand = brands.get(cafe.id) ?? null;
  const isBranch = (c: BranchCafe) => brand !== null && brands.get(c.id)?.id === brand.id;
  const rest = cafes.filter((c) => c.id !== cafe.id);
  const others = rest.filter((c) => !isBranch(c));
  return {
    brand,
    branches: rest.filter(isBranch),
    suggestions: others.flatMap((c) => {
      const hint = branchHint(cafe, c);
      return hint ? [{ ...c, hint }] : [];
    }),
    others,
  };
}

/** Resumen del renglón: con cuáles está ligada o si hay alguna por revisar. */
export function describeBranches({ branches, suggestions }: BranchOptions): string {
  if (branches.length > 0) return `Ligada con ${branches.map((c) => c.name).join(", ")}`;
  if (suggestions.length > 0) return `Podría ir con ${suggestions.map((c) => c.name).join(", ")}`;
  return "Liga las cafeterías de la misma marca";
}
