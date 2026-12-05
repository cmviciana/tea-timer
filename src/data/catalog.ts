import { MORE_TEAS } from './teas-more';
import { TEAS as CORE } from './teas';
import type { Tea } from './types';

/** Built-in catalog: core teas first, then the extended list, with no duplicate ids. */
export const CATALOG: Tea[] = (() => {
  const seen = new Set<string>();
  return [...CORE, ...MORE_TEAS].filter((t) => (seen.has(t.id) ? false : (seen.add(t.id), true)));
})();
