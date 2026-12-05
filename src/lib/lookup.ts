import { CATEGORY_PRESET, PRESETS } from '../data/presets';
import { CATEGORIES, type Category, type Tea } from '../data/types';

/** A tea found online. Brewing values are estimated from its category. */
export interface FoundTea {
  tea: Tea;
  summary: string;
  sourceUrl: string;
}

const API = 'https://en.wikipedia.org';
const HEADERS = { 'Api-User-Agent': 'TeaTimerApp/1.0 (tea brewing timer)', Accept: 'application/json' };

// Specific kinds come first so "pu-erh is a dark tea" is filed as pu-erh.
const KINDS: [Category, RegExp][] = [
  ['puerh', /pu[- ']?erh|pu'er|puer/i],
  ['oolong', /oolong|wulong|dan ?cong|rock tea|yancha/i],
  ['dark', /dark tea|hei ?cha|heicha|post-fermented|fermented tea/i],
  ['yellow', /yellow tea|huang ?cha/i],
  ['white', /white tea|bai ?cha/i],
  ['black', /black tea|red tea|hong ?cha/i],
  ['green', /green tea|sencha|matcha|gyokuro|lü ?cha|lv ?cha/i],
];

/** Picks the tea category a description states, or null if it isn't about tea. */
export function classify(text: string): Category | null {
  // Pu-erh is often described as a "fermented" or "dark" tea; its own name wins.
  if (KINDS[0]![1].test(text.slice(0, 160))) return 'puerh';
  // Otherwise prefer the category in the defining sentence: "X is a green tea ...".
  const defining = text.match(/\bis (?:an? |the )?(?:[\w-]+ ){0,4}?(green|white|yellow|oolong|black|red|dark|pu[- ']?erh|post-fermented|fermented) tea\b/i);
  if (defining) {
    const w = defining[1]!.toLowerCase();
    if (w === 'red') return 'black';
    if (w === 'fermented' || w === 'post-fermented') return 'dark';
    if (w.startsWith('pu')) return 'puerh';
    return w as Category;
  }
  for (const [cat, re] of KINDS) if (re.test(text)) return cat;
  return null;
}

/** Pulls a place out of phrases like "grown in Anji County, Zhejiang". */
export function guessOrigin(text: string): string {
  const m = text.match(/\b(?:grown|produced|cultivated|made|originat\w*|comes?|from)\s+(?:mainly\s+|primarily\s+|chiefly\s+)?(?:in|from|on)\s+(?:the\s+)?([A-Z][^.;()]{2,80}?)(?=[.;(]|,\s(?:and|which|where|it)\b|\s(?:and|which|where)\s|$)/);
  return m ? m[1]!.trim().replace(/,$/, '') : 'Origin not stated';
}

export const slug = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

/** Turns a Wikipedia page summary into a catalog entry, or null if the page isn't a tea. */
export function teaFromSummary(title: string, description: string, extract: string, url: string): FoundTea | null {
  const text = `${description}. ${extract}`;
  if (!/\btea\b/i.test(text)) return null;
  const cat = classify(text);
  if (!cat) return null;
  const preset = PRESETS[CATEGORY_PRESET[cat]];
  const first = extract.split(/(?<=\.)\s/)[0] ?? extract;
  return {
    summary: extract,
    sourceUrl: url,
    tea: {
      id: `web-${slug(title)}`,
      name: title,
      category: cat,
      origin: guessOrigin(extract),
      note: `${first} Brewing times are estimated from typical ${CATEGORIES[cat].label.toLowerCase()} tea settings: taste and adjust.`,
      liquor: CATEGORIES[cat].colour,
      gongfu: { ...preset.gongfu },
      western: { ...preset.western },
      source: 'web',
      sourceUrl: url,
    },
  };
}

async function getJson(url: string, signal?: AbortSignal): Promise<any> {
  const res = await fetch(url, { headers: HEADERS, signal });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

/**
 * Searches Wikipedia for teas matching the query and returns the ones that read as a tea,
 * best match first. Throws on network failure so the screen can say it's offline.
 */
export async function searchOnline(query: string, signal?: AbortSignal): Promise<FoundTea[]> {
  const q = query.trim();
  if (q.length < 2) return [];
  const search = await getJson(
    `${API}/w/api.php?action=query&list=search&format=json&srlimit=6&srsearch=${encodeURIComponent(`${q} tea`)}`,
    signal,
  );
  const titles: string[] = (search?.query?.search ?? []).map((r: { title: string }) => r.title);
  const pages = await Promise.all(
    titles.slice(0, 5).map((t) =>
      getJson(`${API}/api/rest_v1/page/summary/${encodeURIComponent(t.replace(/ /g, '_'))}`, signal).catch(() => null),
    ),
  );
  const out: FoundTea[] = [];
  for (const p of pages) {
    if (!p || p.type === 'disambiguation') continue;
    const found = teaFromSummary(p.title ?? '', p.description ?? '', p.extract ?? '', p.content_urls?.mobile?.page ?? `${API}/wiki/${encodeURIComponent(p.title ?? '')}`);
    if (found && !out.some((f) => f.tea.id === found.tea.id)) out.push(found);
  }
  return out;
}
