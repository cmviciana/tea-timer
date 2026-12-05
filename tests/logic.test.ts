import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CATALOG } from '../src/data/catalog';
import { buildSteps, fmtClock, fmtShort, leafGrams, parseTimes, remaining } from '../src/lib/brew';
import { classify, guessOrigin, teaFromSummary } from '../src/lib/lookup';
import { filterTeas } from '../src/lib/search';

test('catalog is large, unique and sane', () => {
  assert.ok(CATALOG.length >= 150, `only ${CATALOG.length} teas`);
  const ids = new Set(CATALOG.map((t) => t.id));
  assert.equal(ids.size, CATALOG.length);
  for (const t of CATALOG) {
    for (const p of [t.gongfu, t.western]) {
      assert.ok(p.tempC >= 50 && p.tempC <= 100, `${t.id} temp ${p.tempC}`);
      assert.ok(p.gramsPer100ml > 0 && p.gramsPer100ml <= 10, `${t.id} grams`);
      assert.ok(p.infusionsSec.length > 0 && p.infusionsSec.every((s) => s > 0 && s < 3600), `${t.id} times`);
    }
  }
});

test('steps include rinse first and honour custom times', () => {
  const shou = CATALOG.find((t) => t.id === 'shou')!;
  const steps = buildSteps(shou.gongfu);
  assert.equal(steps[0]!.rinse, true);
  assert.equal(steps[1]!.n, 1);
  const custom = buildSteps(shou.gongfu, [5, 6]);
  assert.deepEqual(custom.map((s) => s.sec), [shou.gongfu.rinseSec, 5, 6]);
});

test('formatting and parsing', () => {
  assert.equal(fmtShort(45), '45s');
  assert.equal(fmtShort(150), '2:30');
  assert.equal(fmtClock(9.2), '0:10');
  assert.deepEqual(parseTimes('10, 15 1:30, x, 0, 5000'), [10, 15, 90]);
  assert.equal(leafGrams(100, 6), 6);
  assert.equal(leafGrams(150, 5), 7.5);
  assert.equal(remaining(1000, 2000), 0);
  assert.equal(remaining(5000, 2000), 3);
});

test('search ignores spacing: "anji bai cha" finds An Ji Bai Cha', () => {
  for (const q of ['anji bai cha', 'An Ji', 'anjibaicha', '安吉白茶']) {
    assert.ok(filterTeas(CATALOG, q, 'all').some((t) => t.id === 'anjibaicha'), q);
  }
  assert.ok(filterTeas(CATALOG, 'wuyi', 'oolong').length >= 5);
  assert.equal(filterTeas(CATALOG, 'wuyi', 'green').length, 0);
});

test('classifies teas from their defining sentence', () => {
  assert.equal(classify('Anji bai cha is a green tea from Anji County. Its name means white tea.'), 'green');
  assert.equal(classify('Tieguanyin is a variety of Chinese oolong tea.'), 'oolong');
  assert.equal(classify('Pu-erh is a variety of fermented tea produced in Yunnan.'), 'puerh');
  assert.equal(classify('Keemun is a famous Chinese black tea.'), 'black');
  assert.equal(classify('Dianhong is a relatively high-end Chinese red tea.'), 'black');
  assert.equal(classify('A teapot is a vessel.'), null);
});

test('guesses origin and builds an estimated tea', () => {
  assert.equal(guessOrigin('It is grown in Anji County, Zhejiang. It is pale.'), 'Anji County, Zhejiang');
  assert.equal(guessOrigin('A tea.'), 'Origin not stated');
  const f = teaFromSummary('Anji bai cha', 'Chinese green tea', 'Anji bai cha is a green tea grown in Anji County, Zhejiang. It is famous.', 'https://example.org');
  assert.ok(f);
  assert.equal(f!.tea.category, 'green');
  assert.equal(f!.tea.source, 'web');
  assert.equal(f!.tea.id, 'web-anji-bai-cha');
  assert.equal(teaFromSummary('Kettle', 'Kitchen item', 'A kettle boils water.', 'x'), null);
});
