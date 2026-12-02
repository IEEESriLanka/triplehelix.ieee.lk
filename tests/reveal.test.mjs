import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { REVEAL_BOOT } from '../js/theme.js';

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
  // Behaviour is covered below (js-on appears with no boot; a late arrival after
  // the boot gave up does not re-add it). This pins the exact guarded statement
  // as the first one, so it cannot drift into something incidental.
  const js = await readFile('js/site.js', 'utf8');
  const first = js
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith('//') && !l.startsWith('import '))[0];
  assert.equal(first, "if (!window.__revealGaveUp) document.documentElement.classList.add('js-on');");
});

// Bodies of every @media block whose condition matches `cond`, found by
// balancing braces so nesting depth and minification do not matter.
function mediaBlocks(css, cond) {
  const out = [];
  const re = /@media([^{]*)\{/g;
  let m;
  while ((m = re.exec(css))) {
    if (!cond.test(m[1])) continue;
    let depth = 1;
    let i = re.lastIndex;
    while (i < css.length && depth) {
      if (css[i] === '{') depth++;
      else if (css[i] === '}') depth--;
      i++;
    }
    out.push(css.slice(re.lastIndex, i - 1));
  }
  return out;
}

function forcesRevealVisible(body) {
  return rules(body).some(
    (r) => r.selectors.includes('.js-on .reveal') && /opacity\s*:\s*1/.test(r.body) && /transform\s*:\s*none/.test(r.body),
  );
}

test('reveal is disabled under reduced motion', async () => {
  const css = await readFile('css/app.css', 'utf8');
  const blocks = mediaBlocks(css, /prefers-reduced-motion:\s*reduce/);
  assert.ok(blocks.some(forcesRevealVisible), 'reduced motion must force reveals visible');
});

test('reveal is forced visible when printing or saving as PDF', async () => {
  const css = await readFile('css/app.css', 'utf8');
  const blocks = mediaBlocks(css, /(^|[\s,(])print([\s,)]|$)/);
  assert.ok(blocks.some(forcesRevealVisible), 'print must force reveals visible');
});

test('controls that need script only appear once site.js is ready', async () => {
  const css = await readFile('css/app.css', 'utf8');
  const all = rules(css);
  for (const cls of ['.theme-toggle', '.menu-btn']) {
    assert.ok(all.some((r) => r.selectors.includes(`.js-ready ${cls}`) && /display\s*:\s*inline-flex/.test(r.body)), `${cls} needs a .js-ready show rule`);
  }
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
async function load({ reveals = [], io = true, reduced = false, themeBtn = null, theme = 'light', pre = null, ids = {}, ioThrows = false, carousels = [] } = {}) {
  const html = pre ? pre.html : el();
  html.dataset.theme = theme;
  const observed = [];
  let ioCallback = null;
  const doc = {
    readyState: 'complete',
    documentElement: html,
    body: el(),
    addEventListener() {},
    getElementById: (id) => ids[id] || null,
    querySelector: () => null,
    querySelectorAll: (sel) => {
      if (sel === '.reveal') return reveals;
      if (sel === '[data-carousel]') return carousels;
      if (sel === '[data-theme-toggle]') return themeBtn ? [themeBtn] : [];
      return [];
    },
  };
  const store = {};
  Object.assign(globalThis, {
    document: doc,
    window: Object.assign(pre ? pre.win : {}, { addEventListener() {}, matchMedia: () => ({ matches: reduced }), innerHeight: 800, scrollY: 0 }),
    ...(pre ? { clearTimeout: pre.sched.clear } : {}),
    location: { protocol: 'https:' },
    localStorage: { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = v; } },
    sessionStorage: { getItem: () => null, setItem() {} },
  });
  if (io) {
    globalThis.IntersectionObserver = class {
      constructor(cb) { if (ioThrows) throw new Error('boom'); ioCallback = cb; }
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

// ---- REVEAL_BOOT: js-on before paint, self-expiring if site.js never runs ----

function bootReveal() {
  const html = el();
  const win = {};
  const timers = new Map();
  let id = 0;
  const sched = {
    set: (fn) => { timers.set(++id, fn); return id; },
    clear: (t) => { timers.delete(t); },
    fireAll: () => { for (const [k, fn] of [...timers]) { timers.delete(k); fn(); } },
    pending: () => timers.size,
  };
  new Function('document', 'window', 'setTimeout', REVEAL_BOOT)({ documentElement: html }, win, sched.set);
  return { html, win, sched };
}

test('REVEAL_BOOT adds js-on synchronously', () => {
  const { html, win } = bootReveal();
  assert.ok(html.classes.has('js-on'));
  assert.notEqual(win.__revealTimer, undefined);
});

test('with no site.js, the timer removes js-on so reveals fall back to visible', () => {
  const { html, sched } = bootReveal();
  sched.fireAll();
  assert.ok(!html.classes.has('js-on'));
});

test('when site.js initialises first, js-on survives past the timer', async () => {
  const pre = bootReveal();
  await load({ pre });
  pre.sched.fireAll();
  assert.ok(pre.html.classes.has('js-on'));
  assert.equal(pre.sched.pending(), 0);
});

test('the boot timer is long enough for a slow connection but short enough to rescue the page', () => {
  const ms = Number(/\}, (\d+)\)/.exec(REVEAL_BOOT)[1]);
  assert.ok(ms >= 2000 && ms <= 3000, `timer is ${ms}ms`);
});

test('a throw while wiring reveals does not cancel the timer, so content is rescued', async () => {
  const pre = bootReveal();
  await assert.rejects(load({ pre, reveals: [el()], ioThrows: true }));
  assert.equal(pre.sched.pending(), 1, 'timer must still be armed');
  pre.sched.fireAll();
  assert.ok(!pre.html.classes.has('js-on'));
});

test('site.js arriving after the timer fired does not hide visible content again', async () => {
  const pre = bootReveal();
  pre.sched.fireAll();
  assert.ok(!pre.html.classes.has('js-on'));
  await load({ pre });
  assert.ok(!pre.html.classes.has('js-on'), 'js-on must not come back');
  assert.ok(pre.html.classes.has('js-ready'), 'controls still come alive');
});

test('mobile menu closes on any link, including index.html#section links', async () => {
  const link = el();
  link.getAttribute = () => 'index.html#about';
  const menu = el();
  menu.querySelectorAll = (sel) => (sel === 'a' ? [link] : []);
  const btn = el();
  await load({ ids: { 'mobile-menu': menu, 'mobile-menu-button': btn } });
  btn.fire('click');
  assert.ok(menu.classes.has('is-open'));
  assert.equal(btn.attrs['aria-expanded'], 'true');
  link.fire('click');
  assert.ok(!menu.classes.has('is-open'));
  assert.equal(btn.attrs['aria-expanded'], 'false');
});

function navFixture() {
  const link = el();
  const menu = el();
  menu.querySelectorAll = (sel) => (sel === 'a' ? [link] : []);
  const btn = el();
  const toggle = el();
  return { link, menu, btn, toggle, ids: { 'mobile-menu': menu, 'mobile-menu-button': btn } };
}

test('a failure in a later section (carousel) leaves navigation reachable', async () => {
  const { menu, btn, toggle, ids } = navFixture();
  const broken = el({ querySelector: () => { throw new Error('carousel boom'); } });
  const pre = bootReveal();
  await assert.rejects(load({ pre, ids, themeBtn: toggle, carousels: [broken] }));
  const root = pre.html;
  assert.ok(root.classes.has('js-ready'), 'controls were already wired when the failure hit');
  // The menu button works and opens the menu: links are reachable.
  btn.fire('click');
  assert.ok(menu.classes.has('is-open'));
  // The theme toggle was wired before the failure too.
  toggle.fire('click');
  assert.equal(root.dataset.theme, 'night');
});

test('a failure before the menu is wired never sets js-ready, so the menu stays visible', async () => {
  const { menu, ids } = navFixture();
  const pre = bootReveal();
  await assert.rejects(load({ pre, ids, reveals: [el()], ioThrows: true }));
  assert.ok(!pre.html.classes.has('js-ready'));
  assert.ok(!menu.classes.has('is-open'), 'menu was never touched, CSS leaves it visible without js-ready');
});

test('the handover snippet inlines both boot strings verbatim, in one block', async () => {
  const { THEME_BOOT } = await import('../js/theme.js');
  const doc = await readFile('docs/chrome-snippets.html', 'utf8');
  assert.ok(doc.includes(`<script>\n${THEME_BOOT}\n\n${REVEAL_BOOT}\n</script>`));
});

test('site.js carries no Lucide dependency', async () => {
  const js = await readFile('js/site.js', 'utf8');
  assert.doesNotMatch(js, /lucide/i);
});
