import type { PostStyle } from "../../domain/content";

/** Una sombra plana corrida `from`..`to` píxeles hacia abajo y a la derecha, como en un rótulo pintado. */
export interface Extrude {
  color: string;
  from: number;
  to: number;
}

export interface Lettering {
  family: string;
  weight: number;
  lineHeight: number;
  /** Espacio entre letras, en proporción al tamaño. */
  tracking?: number;
  /** Espacio extra entre palabras, en proporción al tamaño. */
  wordGap?: number;
}

/** [fondo, figura, detalle] de cada azulejo, junto con el dibujo que lleva (0 a 3). */
export type TileColors = readonly [design: 0 | 1 | 2 | 3, background: string, shape: string, detail: string];

export interface Theme {
  special: boolean;
  display: Lettering;
  accent: Lettering;
  forest: string;
  /** Tono claro del principal, para fondos. */
  leaf: string;
  /** Fondo de los anuncios. */
  ground: string;
  clay: string;
  /** Terracota legible como texto. */
  clayText: string;
  tiles: readonly TileColors[];
  tileSize: number;
}

/** Los mismos valores que los tokens de `globals.css`; el canvas no lee clases de Tailwind. */
export const COLOR = {
  paper: "#f5ede1",
  card: "#fffbf5",
  cream: "#efe4d3",
  latte: "#dccdb8",
  leaf: "#dde7da",
  ink: "#2f4535",
  bean: "#7f3e2c",
  promo: "#f3ddd2",
  butter: "#f3e3b8",
  mustard: "#e8b33f",
  mustardLight: "#efc566",
  peach: "#ecc3ae",
  maroon: "#5e2416",
} as const;

export const NUNITO = (weight: number, lineHeight = 1.25): Lettering => ({ family: "var(--font-nunito)", weight, lineHeight });
export const HAND: Lettering = { family: "var(--font-caveat)", weight: 700, lineHeight: 1.06 };

const FRAUNCES: Lettering = { family: "PostFraunces", weight: 700, lineHeight: 1.06, tracking: -0.015 };
const RANCHERS: Lettering = { family: "PostRanchers", weight: 400, lineHeight: 1, wordGap: 0.14 };
const SHRIKHAND: Lettering = { family: "PostShrikhand", weight: 400, lineHeight: 1.08 };

const FOREST = "#44604a";
const CLAY = "#d98a6c";
const CLAY_DEEP = "#a8553a";
const SIGN_GREEN = "#2f4f38";
const SIGN_RED = "#c9573a";

export const THEMES: Record<PostStyle, Theme> = {
  diario: {
    special: false,
    display: FRAUNCES,
    accent: FRAUNCES,
    forest: FOREST,
    leaf: COLOR.leaf,
    ground: COLOR.promo,
    clay: CLAY,
    clayText: CLAY_DEEP,
    tileSize: 90,
    tiles: [
      [0, COLOR.card, CLAY_DEEP, COLOR.leaf],
      [1, COLOR.leaf, FOREST, COLOR.card],
      [2, COLOR.card, FOREST, CLAY],
      [3, FOREST, COLOR.leaf, CLAY],
      [1, COLOR.card, CLAY, COLOR.leaf],
      [3, COLOR.leaf, FOREST, CLAY],
      [0, COLOR.cream, FOREST, CLAY],
      [2, CLAY, COLOR.card, COLOR.cream],
    ],
  },
  especial: {
    special: true,
    display: RANCHERS,
    accent: SHRIKHAND,
    forest: SIGN_GREEN,
    leaf: COLOR.leaf,
    ground: COLOR.mustard,
    clay: SIGN_RED,
    clayText: "#a8432a",
    tileSize: 135,
    tiles: [
      [0, COLOR.card, SIGN_RED, SIGN_GREEN],
      [1, SIGN_GREEN, COLOR.card, COLOR.mustard],
      [2, COLOR.card, SIGN_GREEN, SIGN_RED],
      [3, COLOR.mustard, SIGN_GREEN, SIGN_RED],
      [1, COLOR.card, SIGN_RED, SIGN_GREEN],
      [0, SIGN_GREEN, COLOR.mustard, COLOR.card],
      [3, COLOR.card, SIGN_GREEN, SIGN_RED],
      [2, SIGN_RED, COLOR.card, COLOR.mustard],
    ],
  },
};

/** El mismo diseño con otro color en lugar del verde. */
export function brandTheme(theme: Theme, colors: Pick<Theme, "forest" | "leaf">): Theme {
  const swap = (c: string) => (c === theme.forest ? colors.forest : c === theme.leaf ? colors.leaf : c);
  return { ...theme, ...colors, ground: theme.special ? theme.ground : colors.leaf, tiles: theme.tiles.map(([design, ...tones]) => [design, swap(tones[0]), swap(tones[1]), swap(tones[2])] as const) };
}
