import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

// Every innermost rule in the minified css as { selectors, body }.
function rules(css) {
  const out = [];
  const re = /(?<=^|[{};])\s*([^{};@][^{}]*)\{([^{}]*)\}/g;
  let m;
  while ((m = re.exec(css))) out.push({ selectors: m[1].split(',').map((s) => s.trim()), body: m[2] });
  return out;
}

const HIDES_OPACITY = /opacity\s*:\s*0(?![.\d])/;

test('reveal styles are opt-in, so content is visible without JS', async () => {
  const css = await readFile('css/app.css', 'utf8');
  // A selector that can match without the js-on ancestor must never hide content.
  const hides = (b) => HIDES_OPACITY.test(b) || /visibility\s*:\s*hidden/.test(b);
  for (const { selectors, body } of rules(css)) {
    for (const sel of selectors) {
      if (/\.reveal(?![-\w])/.test(sel) && !/\.js-on/.test(sel)) {
        assert.ok(!hides(body), `${sel} hides content without JS`);
      }
    }
  }
  assert.match(css, /\.js-on\s+\.reveal/);
  const all = rules(css);
  assert.ok(all.some((r) => r.selectors.includes('.js-on .reveal') && HIDES_OPACITY.test(r.body)), '.js-on .reveal must carry the hidden state');
  assert.ok(
    all.some((r) => r.selectors.some((s) => /\.js-on \.reveal\.reveal-in/.test(s)) && /opacity\s*:\s*1/.test(r.body)),
    'reveal-in must restore opacity',
  );
});

test('site.js marks the document before any reveal styling applies', async () => {
  const js = await readFile('js/site.js', 'utf8');
  assert.match(js, /classList\.add\('js-on'\)/);
  const first = js
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith('//') && !l.startsWith('import '))[0];
  assert.match(first, /classList\.add\('js-on'\)/, 'js-on must be the first statement');
});

test('reveal is disabled under reduced motion', async () => {
  const css = await readFile('css/app.css', 'utf8');
  const at = css.search(/@media[^{]*prefers-reduced-motion:\s*reduce\)?\s*\{/);
  assert.notEqual(at, -1);
  const block = css.slice(at, css.indexOf('}}', at) + 2);
  assert.match(block, /\.js-on \.reveal/);
  assert.match(block, /opacity\s*:\s*1/);
  assert.match(block, /transform\s*:\s*none/);
});

// ---- behaviour of js/site.js against a small fake DOM ----

function el(extra = {}) {
  const classes = new Set(extra.classes || []);
  const attrs = {};
  const listeners = {};
  return {
    dataset: {},
    classList: {
      add: (...c) => c.forEach((x) => classes.add(x)),
      remove: (...c) => c.forEach((x) => classes.delete(x)),
      toggle: (c, on) => {
        const v = on === undefined ? !classes.has(c) : on;
        if (v) classes.add(c); else classes.delete(c);
        return v;
      },
      contains: (c) => classes.has(c),
    },
    setAttribute: (k, v) => { attrs[k] = String(v); },
    getAttribute: (k) => attrs[k] ?? null,
    addEventListener: (t, f) => { (listeners[t] ||= []).push(f); },
    fire: (t, e = {}) => (listeners[t] || []).forEach((f) => f(e)),
    getBoundingClientRect: () => ({ top: 5000, bottom: 5100 }),
    querySelectorAll: () => [],
    querySelector: () => null,
    classes,
    attrs,
    ...extra,
  };
}

let n = 0;
async function load({ reveals = [], io = true, reduced = false, themeBtn = null, theme = 'light' } = {}) {
  const html = el();
  html.dataset.theme = theme;
  const observed = [];
  let ioCallback = null;
  const doc = {
    readyState: 'complete',
    documentElement: html,
    body: el(),
    addEventListener() {},
    getElementById: () => null,
    querySelector: () => null,
    querySelectorAll: (sel) => {
      if (sel === '.reveal') return reveals;
      if (sel === '[data-theme-toggle]') return themeBtn ? [themeBtn] : [];
      return [];
    },
  };
  const store = {};
  Object.assign(globalThis, {
    document: doc,
    window: { addEventListener() {}, matchMedia: () => ({ matches: reduced }), innerHeight: 800, scrollY: 0 },
    location: { protocol: 'https:' },
    localStorage: { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = v; } },
    sessionStorage: { getItem: () => null, setItem() {} },
  });
  if (io) {
    globalThis.IntersectionObserver = class {
      constructor(cb) { ioCallback = cb; }
      observe(t) { observed.push(t); }
      unobserve(t) { observed.splice(observed.indexOf(t), 1); }
    };
  } else {
    delete globalThis.IntersectionObserver;
  }
  await import(`../js/site.js?run=${n++}`);
  return { html, observed, fire: (target) => ioCallback([{ isIntersecting: true, target }]), store };
}

test('site.js flags the document and observes reveal elements', async () => {
  const a = el();
  const b = el();
  const { html, observed, fire } = await load({ reveals: [a, b] });
  assert.ok(html.classes.has('js-on'));
  assert.deepEqual(observed, [a, b]);
  assert.ok(!a.classes.has('reveal-in'));
  fire(a);
  assert.ok(a.classes.has('reveal-in'));
  assert.deepEqual(observed, [b], 'revealed elements are no longer observed');
});

test('without IntersectionObserver every reveal is shown at once', async () => {
  const a = el();
  const b = el();
  await load({ reveals: [a, b], io: false });
  assert.ok(a.classes.has('reveal-in') && b.classes.has('reveal-in'));
});

test('under reduced motion every reveal is shown at once', async () => {
  const a = el();
  const { observed } = await load({ reveals: [a], reduced: true });
  assert.ok(a.classes.has('reveal-in'));
  assert.equal(observed.length, 0);
});

test('theme toggle reflects the theme in aria-pressed and flips it on click', async () => {
  const btn = el();
  const { html, store } = await load({ themeBtn: btn, theme: 'night' });
  assert.equal(btn.attrs['aria-pressed'], 'true');
  btn.fire('click');
  assert.equal(html.dataset.theme, 'light');
  assert.equal(btn.attrs['aria-pressed'], 'false');
  assert.equal(store.theme, 'light');
  btn.fire('click');
  assert.equal(html.dataset.theme, 'night');
  assert.equal(btn.attrs['aria-pressed'], 'true');
});

test('site.js carries no Lucide dependency', async () => {
  const js = await readFile('js/site.js', 'utf8');
  assert.doesNotMatch(js, /lucide/i);
});
