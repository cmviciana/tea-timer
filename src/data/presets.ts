import type { BrewParams, Category, Tea } from './types';
import { CATEGORIES } from './types';

const gf = (tempC: number, g: number, rinseSec: number, infusionsSec: number[]): BrewParams => ({ tempC, gramsPer100ml: g, rinseSec, infusionsSec });
const w = (tempC: number, g: number, infusionsSec: number[]): BrewParams => ({ tempC, gramsPer100ml: g, rinseSec: 0, infusionsSec });

/**
 * Brewing styles shared by many teas. Each is a typical starting point drawn from common
 * vendor and tea-school guides; individual teas can override any field.
 */
export const PRESETS = {
  greenCN: { gongfu: gf(80, 5, 0, [10, 15, 20, 30, 40, 50]), western: w(80, 1, [120, 150, 180]) },
  greenDelicate: { gongfu: gf(75, 4, 0, [10, 15, 20, 30, 40]), western: w(75, 1, [90, 120, 150]) },
  greenBold: { gongfu: gf(85, 5, 0, [10, 15, 20, 30, 45, 60]), western: w(85, 1, [120, 180, 240]) },
  greenJP: { gongfu: gf(70, 5, 0, [60, 15, 30, 60]), western: w(75, 1, [60, 90, 120]) },
  greenJPDeep: { gongfu: gf(70, 5, 0, [45, 10, 20, 45]), western: w(75, 1, [45, 60, 90]) },
  greenJPHot: { gongfu: gf(90, 4, 0, [30, 15, 30, 60]), western: w(90, 1, [60, 90, 120]) },
  white: { gongfu: gf(85, 5, 0, [20, 25, 35, 45, 60, 80, 100]), western: w(85, 1.5, [240, 300, 360]) },
  whiteLeaf: { gongfu: gf(90, 5, 0, [15, 20, 30, 40, 50, 60, 80]), western: w(90, 1.2, [180, 240, 300]) },
  yellow: { gongfu: gf(80, 5, 0, [15, 20, 30, 40, 50, 60]), western: w(80, 1, [150, 180, 240]) },
  oolongLight: { gongfu: gf(85, 5, 0, [15, 20, 30, 40, 50, 60, 80]), western: w(85, 1.2, [180, 240, 300]) },
  oolongRolled: { gongfu: gf(95, 6, 5, [30, 20, 25, 30, 40, 50, 60, 90]), western: w(95, 1.2, [180, 240, 300]) },
  oolongRoast: { gongfu: gf(100, 6, 5, [20, 15, 20, 25, 35, 45, 60, 90]), western: w(100, 1.2, [180, 240, 300]) },
  yancha: { gongfu: gf(100, 6, 5, [10, 15, 20, 25, 35, 45, 55, 70, 90]), western: w(100, 1.2, [180, 240, 300]) },
  dancong: { gongfu: gf(95, 6, 5, [5, 10, 15, 20, 25, 35, 45, 55, 70, 90]), western: w(95, 1, [120, 180, 240]) },
  black: { gongfu: gf(95, 5, 0, [10, 15, 20, 30, 40, 50, 60, 80]), western: w(95, 1, [180, 240]) },
  blackStrong: { gongfu: gf(95, 4, 0, [10, 20, 30, 45, 60, 90]), western: w(100, 1, [240, 300]) },
  blackLight: { gongfu: gf(85, 4, 0, [15, 25, 35, 45, 60, 80]), western: w(85, 1, [150, 210]) },
  sheng: { gongfu: gf(95, 6, 10, [8, 12, 15, 25, 30, 40, 45, 55, 70, 80, 95, 105]), western: w(95, 1.2, [120, 180, 240]) },
  shengAged: { gongfu: gf(100, 6, 10, [10, 15, 20, 30, 40, 50, 60, 75, 90, 110, 130, 150]), western: w(100, 1.2, [180, 240, 300]) },
  shou: { gongfu: gf(100, 6, 15, [10, 15, 20, 25, 35, 45, 55, 70, 90, 110, 130, 160]), western: w(100, 1.2, [180, 240, 300]) },
  dark: { gongfu: gf(100, 5, 10, [10, 15, 20, 30, 40, 50, 60, 80, 100, 120]), western: w(100, 1, [180, 240, 300]) },
} satisfies Record<string, { gongfu: BrewParams; western: BrewParams }>;
export type PresetName = keyof typeof PRESETS;

/** The preset used when all we know about a tea is its category (e.g. an online lookup). */
export const CATEGORY_PRESET: Record<Category, PresetName> = {
  green: 'greenCN',
  white: 'whiteLeaf',
  yellow: 'yellow',
  oolong: 'oolongRolled',
  black: 'black',
  puerh: 'sheng',
  dark: 'dark',
};

export const LIQUOR = { roast: '#a8601f', shou: '#3f1a0a', aged: '#b0581c', hoji: '#9a5a2a', light: '#c9b24a' } as const;

interface Extra {
  liquor?: string;
  gongfu?: Partial<BrewParams>;
  western?: Partial<BrewParams>;
}

/** Builds a catalog entry from a preset plus optional overrides. */
export function tea(id: string, name: string, local: string, category: Category, origin: string, preset: PresetName, note: string, x: Extra = {}): Tea {
  const p = PRESETS[preset];
  return {
    id,
    name,
    local: local || undefined,
    category,
    origin,
    note,
    liquor: x.liquor ?? CATEGORIES[category].colour,
    gongfu: { ...p.gongfu, ...x.gongfu },
    western: { ...p.western, ...x.western },
  };
}
