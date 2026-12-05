// Writes the catalog in the web page's compact shape (used to sync the web version).
import { writeFileSync } from 'node:fs';
import { CATALOG } from '../src/data/catalog';
const p = (b: { tempC: number; gramsPer100ml: number; rinseSec: number; infusionsSec: number[] }) => ({ t: b.tempC, g: b.gramsPer100ml, r: b.rinseSec, s: b.infusionsSec });
const out = CATALOG.map((t) => ({ id: t.id, name: t.name, loc: t.local ?? '', cat: t.category, origin: t.origin, note: t.note, liq: t.liquor, gf: p(t.gongfu), w: p(t.western) }));
writeFileSync(process.argv[2]!, JSON.stringify(out));
console.log(out.length);
