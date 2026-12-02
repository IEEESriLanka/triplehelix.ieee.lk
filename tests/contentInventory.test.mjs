import { test } from 'node:test';
import assert from 'node:assert/strict';
import { extractInventory } from '../scripts/content-inventory.mjs';

test('collects visible text, normalising whitespace', () => {
  const inv = extractInventory('<p>Triple   Helix\n  Sri Lanka</p>');
  assert.deepEqual(inv.text, ['Triple Helix Sri Lanka']);
});

test('excludes script and style contents', () => {
  const inv = extractInventory('<script>var a=1</script><style>p{}</style><p>Keep</p>');
  assert.deepEqual(inv.text, ['Keep']);
});

test('excludes HTML comments', () => {
  const inv = extractInventory('<!-- <span>Upcoming</span> --><p>Keep</p>');
  assert.deepEqual(inv.text, ['Keep']);
});

test('collects hrefs, srcs and alts', () => {
  const inv = extractInventory('<a href="/r.pdf">R</a><img src="a.jpg" alt="A photo">');
  assert.deepEqual(inv.hrefs, ['/r.pdf']);
  assert.deepEqual(inv.srcs, ['a.jpg']);
  assert.deepEqual(inv.alts, ['A photo']);
});

test('decodes entities so comparisons are not defeated by encoding', () => {
  const inv = extractInventory('<p>Power &amp; Energy</p>');
  assert.deepEqual(inv.text, ['Power & Energy']);
});
