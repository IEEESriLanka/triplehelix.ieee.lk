import { test } from 'node:test';
import assert from 'node:assert/strict';
import { extractInventory } from '../scripts/content-inventory.mjs';
import { comparePage } from '../scripts/content-compare.mjs';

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

const ld = (body) => `<script type="application/ld+json">${body}</script>`;

test('jsonld: reordered and reformatted equivalent block is equal', () => {
  const a = extractInventory(ld('{"@context":"x","@graph":[{"@type":"A","url":"u"}]}'));
  const b = extractInventory(ld('{\n  "@graph": [ { "url": "u", "@type": "A" } ],\n  "@context": "x"\n}'));
  assert.equal(a.jsonld.length, 1);
  assert.deepEqual(a.jsonld, b.jsonld);
});

test('jsonld: block content is not leaked into text, other scripts are ignored', () => {
  const inv = extractInventory(ld('{"a":1}') + '<script>var x=1</script><p>Keep</p>');
  assert.deepEqual(inv.text, ['Keep']);
  assert.equal(inv.jsonld.length, 1);
});

test('jsonld: a changed value inside the graph is reported lost', () => {
  const base = extractInventory(ld('{"@graph":[{"@type":"WebSite","url":"https://a/"}]}'));
  const cur = extractInventory(ld('{"@graph":[{"@type":"WebSite","url":"https://b/"}]}'));
  assert.equal(comparePage('p', base, cur, []).lost.filter((l) => l.kind === 'jsonld').length, 1);
});

test('jsonld: a removed @graph node is reported lost', () => {
  const base = extractInventory(ld('{"@graph":[{"@type":"A"},{"@type":"B"}]}'));
  const cur = extractInventory(ld('{"@graph":[{"@type":"A"}]}'));
  assert.equal(comparePage('p', base, cur, []).lost.filter((l) => l.kind === 'jsonld').length, 1);
});

test('jsonld: a malformed block is captured as normalised raw text, without throwing', () => {
  let inv;
  assert.doesNotThrow(() => { inv = extractInventory(ld('{ "a": 1,\n  oops }')); });
  assert.deepEqual(inv.jsonld, ['{ "a": 1, oops }']);
  assert.equal(comparePage('p', inv, extractInventory(''), []).lost.length, 1);
});

test('attrs: data-youtube, aria-label, srcset, title, value, placeholder are inventoried', () => {
  const inv = extractInventory(
    '<button data-youtube="abc123" data-youtube-title="Pod" aria-label="Play video" title="Tip">x</button>' +
    '<img srcset="a.jpg 1x, b.jpg 2x" src="a.jpg"><input value="Go" placeholder="Your name">'
  );
  assert.deepEqual(inv.attrs.sort(), [
    'aria-label|Play video', 'data-youtube-title|Pod', 'data-youtube|abc123',
    'placeholder|Your name', 'srcset|a.jpg 1x, b.jpg 2x', 'title|Tip', 'value|Go',
  ].sort());
});

test('attrs: dropping data-youtube while keeping the link is a loss', () => {
  const a = extractInventory('<a href="https://youtu.be/x" data-youtube="x">P</a>');
  const b = extractInventory('<a href="https://youtu.be/x">P</a>');
  assert.deepEqual(comparePage('p', a, b, []).lost.map((l) => l.kind), ['attrs']);
});

test('styleurls: url() references inside style attributes are inventoried', () => {
  const inv = extractInventory(`<div style="background-image: url('res/a.jpg'); x: url(&quot;b.png&quot;)"></div>`);
  assert.deepEqual(inv.styleurls, ['res/a.jpg', 'b.png']);
});
