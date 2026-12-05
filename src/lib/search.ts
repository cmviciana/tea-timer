import { CATEGORIES, type Category, type Tea } from '../data/types';

/** Lowercase, accents stripped, and with spaces, hyphens and apostrophes removed. */
export const squash = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[\s'’\-().]+/g, '');

/** Local catalog search: every word must match, ignoring spacing ("anji bai cha" finds "An Ji Bai Cha"). */
export function filterTeas(teas: Tea[], q: string, cat: Category | 'all'): Tea[] {
  const words = q.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const whole = squash(q);
  return teas.filter((t) => {
    if (cat !== 'all' && t.category !== cat) return false;
    if (!words.length) return true;
    const hay = `${t.name} ${t.local ?? ''} ${t.origin} ${CATEGORIES[t.category].label}`;
    const flat = squash(hay);
    return flat.includes(whole) || words.every((w) => flat.includes(squash(w)));
  });
}
