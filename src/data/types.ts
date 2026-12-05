export type Category = 'green' | 'white' | 'yellow' | 'oolong' | 'black' | 'puerh' | 'dark';
export type Method = 'gongfu' | 'western';

export interface BrewParams {
  tempC: number;
  gramsPer100ml: number;
  /** Rinse (wash) length in seconds; 0 means no rinse. */
  rinseSec: number;
  infusionsSec: number[];
}

export interface Tea {
  id: string;
  name: string;
  local?: string;
  category: Category;
  origin: string;
  note: string;
  /** Liquor colour used to tint the cup. */
  liquor: string;
  gongfu: BrewParams;
  western: BrewParams;
  /** 'web' when found online and saved by the user; brewing values are then estimates. */
  source?: 'web' | 'user';
  /** Link to where the description came from. */
  sourceUrl?: string;
}

export const CATEGORIES: Record<Category, { label: string; colour: string }> = {
  green: { label: 'Green', colour: '#9fb93a' },
  white: { label: 'White', colour: '#d8c27e' },
  yellow: { label: 'Yellow', colour: '#d6b22c' },
  oolong: { label: 'Oolong', colour: '#d39a31' },
  black: { label: 'Black', colour: '#a23b16' },
  puerh: { label: 'Pu-erh', colour: '#7d3812' },
  dark: { label: 'Dark', colour: '#5c2a0f' },
};
