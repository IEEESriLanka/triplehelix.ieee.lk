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

test('collects the title text', () => {
  const inv = extractInventory('<head><title> Triple  Helix &amp; Co </title></head>');
  assert.deepEqual(inv.title, ['Triple Helix & Co']);
});

test('collects meta as key|content pairs so a changed value is a different entry', () => {
  const html = '<meta charset="UTF-8"><meta name="description" content="Old"><meta property="og:title" content="T">';
  const a = extractInventory(html);
  assert.deepEqual(a.metas, ['charset|UTF-8', 'description|Old', 'og:title|T']);
  const b = extractInventory(html.replace('Old', 'New'));
  assert.ok(!b.metas.includes('description|Old'));
});

test('collects link rel|href pairs and keeps repeated rels distinct', () => {
  const inv = extractInventory(
    '<link rel="canonical" href="https://x/"><link rel="icon" href="/a.png" sizes="32x32"><link rel="icon" href="/b.png">'
  );
  assert.deepEqual(inv.links, ['canonical|https://x/', 'icon|/a.png', 'icon|/b.png']);
});

test('ignores commented-out head tags', () => {
  const inv = extractInventory('<!-- <meta name="x" content="y"><link rel="canonical" href="/"> -->');
  assert.deepEqual(inv.metas, []);
  assert.deepEqual(inv.links, []);
});
