import type { BrewParams } from '../data/types';

export interface Step {
  rinse: boolean;
  /** 1-based infusion number; 0 for the rinse. */
  n: number;
  sec: number;
}

/** Rinse (if any) followed by each infusion, using custom times when given. */
export function buildSteps(p: BrewParams, custom?: number[] | null): Step[] {
  const steps: Step[] = [];
  if (p.rinseSec > 0) steps.push({ rinse: true, n: 0, sec: p.rinseSec });
  (custom && custom.length ? custom : p.infusionsSec).forEach((sec, i) => steps.push({ rinse: false, n: i + 1, sec }));
  return steps;
}

/** Short label: 45s, 2:30. */
export function fmtShort(sec: number): string {
  const s = Math.max(0, Math.ceil(sec));
  return s < 60 ? `${s}s` : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

/** Clock face: 0:45, 2:30. */
export function fmtClock(sec: number): string {
  const s = Math.max(0, Math.ceil(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

/** Parses "10, 15, 1:30 45" into seconds. Ignores anything invalid or over an hour. */
export function parseTimes(text: string): number[] {
  return text
    .split(/[,\s]+/)
    .filter(Boolean)
    .map((x) => {
      const m = x.match(/^(\d+):(\d{1,2})$/);
      return m ? Number(m[1]) * 60 + Number(m[2]) : Math.round(Number.parseFloat(x));
    })
    .filter((n) => Number.isFinite(n) && n > 0 && n < 3600);
}

/** Leaf for a vessel, rounded to the nearest half gram. */
export function leafGrams(ml: number, gramsPer100ml: number): number {
  return Math.round(((ml * gramsPer100ml) / 100) * 2) / 2;
}

export const toF = (c: number) => Math.round((c * 9) / 5 + 32);

/** Seconds left on a running timer, never negative. */
export function remaining(endAt: number, now: number): number {
  return Math.max(0, (endAt - now) / 1000);
}
