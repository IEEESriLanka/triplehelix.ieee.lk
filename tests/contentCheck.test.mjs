import { test } from 'node:test';
import assert from 'node:assert/strict';
import { comparePage } from '../scripts/content-compare.mjs';

const base = { text: ['Alpha', 'Beta'], hrefs: ['/a'], srcs: [], alts: [], title: ['T'], metas: [], links: [] };
const cur = { ...base, text: ['Alpha'] };
const waiver = { page: 'index.html', kind: 'text', value: 'Beta', reason: 'moved to new page' };

test('reports a loss when nothing is waived', () => {
  const r = comparePage('index.html', base, cur, []);
  assert.deepEqual(r.lost.map((l) => `${l.kind}:${l.value}`), ['text:Beta']);
  assert.deepEqual(r.waived, []);
});

test('a matching waiver suppresses the failure and is reported with its reason', () => {
  const r = comparePage('index.html', base, cur, [waiver]);
  assert.deepEqual(r.lost, []);
  assert.equal(r.waived.length, 1);
  assert.equal(r.waived[0].value, 'Beta');
  assert.equal(r.waived[0].reason, 'moved to new page');
});

for (const [name, patch] of [
  ['page', { page: 'computing.html' }],
  ['kind', { kind: 'hrefs' }],
  ['value', { value: 'Alpha' }],
]) {
  test(`a waiver with a different ${name} suppresses nothing`, () => {
    const r = comparePage('index.html', base, cur, [{ ...waiver, ...patch }]);
    assert.equal(r.lost.length, 1);
    assert.deepEqual(r.waived, []);
  });
}

test('an empty waivers list is not an error', () => {
  assert.doesNotThrow(() => comparePage('index.html', base, base, []));
  assert.deepEqual(comparePage('index.html', base, base, []).lost, []);
});

test('a waiver covers one entry only, not a second lost duplicate kind', () => {
  const b = { ...base, text: ['Alpha', 'Beta', 'Gamma'] };
  const r = comparePage('index.html', b, { ...b, text: ['Alpha'] }, [waiver]);
  assert.deepEqual(r.lost.map((l) => l.value), ['Gamma']);
});

test('baselines predating a kind do not crash', () => {
  const r = comparePage('index.html', { text: ['A'] }, { ...base, text: ['A'] }, []);
  assert.deepEqual(r.lost, []);
});

test('one waiver covers one duplicate; the other lost copies still fail', () => {
  const b = { ...base, text: ['A', 'A', 'A'] };
  const r = comparePage('index.html', b, { ...b, text: [] }, [{ page: 'index.html', kind: 'text', value: 'A', reason: 'r' }]);
  assert.equal(r.waived.length, 1);
  assert.equal(r.lost.length, 2);
});

test('a waiver with count N covers N duplicates, and two waivers cover two', () => {
  const b = { ...base, text: ['A', 'A', 'A'] };
  const gone = { ...b, text: [] };
  const w = { page: 'index.html', kind: 'text', value: 'A', reason: 'r' };
  const counted = comparePage('index.html', b, gone, [{ ...w, count: 2 }]);
  assert.deepEqual([counted.waived.length, counted.lost.length], [2, 1]);
  const twice = comparePage('index.html', b, gone, [w, w]);
  assert.deepEqual([twice.waived.length, twice.lost.length], [2, 1]);
});
