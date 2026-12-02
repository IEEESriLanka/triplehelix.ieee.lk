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
async function load({ reveals = [], io = true, reduced = false, themeBtn = null, theme = 'light', pre = null, ids = {}, ioThrows = false, carousels = [], images = [], createElement = null } = {}) {
  const html = pre ? pre.html : el();
  html.dataset.theme = theme;
  const observed = [];
  let ioCallback = null;
  const doc = {
    readyState: 'complete',
    documentElement: html,
    body: el({ style: {} }),
    addEventListener() {},
    getElementById: (id) => ids[id] || null,
    ...(createElement ? { createElement } : {}),
    querySelector: () => null,
    querySelectorAll: (sel) => {
      if (sel === '.reveal') return reveals;
      if (sel === '[data-carousel]') return carousels;
      if (sel === 'img[data-lightbox]') return images;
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

test('a failure before the menu is wired never sets js-ready, and the boot timer re-opens the menu', async () => {
  const { menu, ids } = navFixture();
  const pre = bootReveal();
  await assert.rejects(load({ pre, ids, reveals: [el()], ioThrows: true }));
  assert.ok(!pre.html.classes.has('js-ready'));
  assert.ok(!menu.classes.has('is-open'), 'menu was never touched');
  // js-on still collapses it for now; the armed timer is what gives it back.
  assert.equal(pre.sched.pending(), 1, 'timer must still be armed');
  pre.sched.fireAll();
  assert.ok(!pre.html.classes.has('js-on'), 'with neither flag, CSS leaves the menu open in flow');
});

// ---- The menu is collapsed from the first frame, by js-on, not js-ready ----
//
// js-ready waits for the deferred module to download, import theme.js and
// run. Gating the collapse on it alone showed every phone a 735px block of
// menu links above the hero until then. These pin the gate to js-on (set in
// <head> before first paint), with js-ready kept as the late-arrival path.

// For a selector ending in `subject`, the <html> classes its prefix requires
// and forbids. :not(.x) forbids x; :has(...) says nothing about <html>
// classes, so it is dropped.
function htmlGate(sel, subject) {
  const prefix = sel.slice(0, sel.length - subject.length);
  const forbidden = [...prefix.matchAll(/:not\(\.([\w-]+)\)/g)].map((m) => m[1]);
  const required = [...prefix.replace(/:(?:not|has)\([^)]*\)/g, '').matchAll(/\.([\w-]+)/g)].map((m) => m[1]);
  return { required, forbidden };
}

// Does any rule whose body passes `bodyTest` apply to `subject` when <html>
// carries exactly `htmlClasses`? Subject must be the selector's last part,
// reached as a descendant (a space before it), so `.js-on .menu-btn` counts
// and `.menu-btn-label` does not.
function applies(css, subject, bodyTest, htmlClasses) {
  return rules(css).some((r) => bodyTest(r.body) && r.selectors.some((s) => {
    if (!s.endsWith(subject)) return false;
    const before = s.slice(0, s.length - subject.length);
    if (before && !before.endsWith(' ')) return false;
    const { required, forbidden } = htmlGate(s, subject);
    return required.every((c) => htmlClasses.has(c)) && !forbidden.some((c) => htmlClasses.has(c));
  }));
}

const HIDDEN = (b) => /display\s*:\s*none/.test(b);
const FIXED = (b) => /position\s*:\s*fixed/.test(b);
const SHOWN = (b) => /display\s*:\s*inline-flex/.test(b);
const collapsed = (css, classes) => applies(css, '.mobile-menu:not(.is-open)', HIDDEN, new Set(classes));

test('the menu collapse is gated on js-on, not on js-ready', async () => {
  const css = await readFile('css/app.css', 'utf8');
  // The load window: REVEAL_BOOT has set js-on, site.js has not run yet.
  assert.ok(collapsed(css, ['js-on']), 'js-on alone must collapse the menu');
  assert.ok(applies(css, '.mobile-menu', FIXED, new Set(['js-on'])), 'js-on alone must take the sheet out of flow');
  assert.ok(applies(css, '.menu-btn', SHOWN, new Set(['js-on'])), 'a collapsed menu must have its button beside it');
  // The collapse must not need js-ready: no collapse rule may require it
  // alongside js-on, or the load window would show the open menu again.
  const subject = '.mobile-menu:not(.is-open)';
  const needsBoth = rules(css).some((r) => HIDDEN(r.body) && r.selectors.some((s) => {
    if (!s.endsWith(subject)) return false;
    const { required } = htmlGate(s, subject);
    return required.includes('js-on') && required.includes('js-ready');
  }));
  assert.ok(!needsBoth, 'no collapse rule may require both flags');
  // site.js arriving after the boot gave up: js-ready without js-on, still collapsed.
  assert.ok(collapsed(css, ['js-ready']), 'the late-arrival path must still collapse it');
  // No script at all: open, in flow, and no dead button.
  assert.ok(!collapsed(css, []), 'with no flags the menu must stay open');
  assert.ok(!applies(css, '.mobile-menu', FIXED, new Set()), 'with no flags the menu must stay in flow');
  assert.ok(!applies(css, '.menu-btn', SHOWN, new Set()), 'with no flags there is no button to tap');
});

test('with no site.js, REVEAL_BOOT expiry re-opens the menu so its links stay reachable', async () => {
  const css = await readFile('css/app.css', 'utf8');
  const { html, sched } = bootReveal();
  // First frame: js-on only, so the menu is already shut, with its button.
  assert.deepEqual([...html.classes], ['js-on']);
  assert.ok(collapsed(css, html.classes), 'collapsed from the first frame');
  assert.ok(applies(css, '.menu-btn', SHOWN, html.classes));
  // site.js never arrives; the 2.5s timer fires.
  sched.fireAll();
  assert.ok(!html.classes.has('js-on') && !html.classes.has('js-ready'));
  assert.ok(!collapsed(css, html.classes), 'the menu must be open again');
  assert.ok(!applies(css, '.mobile-menu', FIXED, html.classes), 'and back in normal flow, below the bar');
  assert.ok(!applies(css, '.menu-btn', SHOWN, html.classes), 'and its unwired button must be gone');
});

test('a throw while wiring the menu leaves the boot timer armed, so the menu re-opens', async () => {
  // The timer used to be stood down straight after the reveals were wired.
  // With js-on collapsing the menu, a throw between there and the menu
  // wiring would have stranded a shut menu behind a dead button.
  const pre = bootReveal();
  const menu = el();
  menu.querySelectorAll = () => [];
  const btn = el({ addEventListener: () => { throw new Error('menu boom'); } });
  await assert.rejects(load({ pre, ids: { 'mobile-menu': menu, 'mobile-menu-button': btn } }));
  assert.ok(!pre.html.classes.has('js-ready'));
  assert.equal(pre.sched.pending(), 1, 'timer must still be armed');
  pre.sched.fireAll();
  assert.ok(!pre.html.classes.has('js-on'), 'js-on comes off, so the menu is open in flow');
});

test('in the load window the hero-page bar carries white ink only on a dark material', async () => {
  // With the menu collapsed by js-on, the hero is under the bar from the
  // first frame, before site.js decides whether the bar may be transparent.
  // White ink in that window must never sit on the light material.
  const css = await readFile('css/app.css', 'utf8');
  const loadWindow = new Set(['js-on']);
  const whiteInk = rules(css).filter((r) => /--chrome-ink\s*:\s*#fff\b/i.test(r.body) && r.selectors.some((s) => {
    if (!s.endsWith(' .site-header')) return false;
    const { required, forbidden } = htmlGate(s, '.site-header');
    return required.every((c) => loadWindow.has(c)) && !forbidden.some((c) => loadWindow.has(c));
  }));
  assert.ok(whiteInk.length, 'the load window has its own bar state');
  for (const r of whiteInk) assert.match(r.body, /background-color\s*:\s*#00051b/i, 'white ink needs the dark material under it (the cover ground)');
});

// ---- Lightbox: no source-less image in markup, no empty src, ever ----
// The block ships with its close button and caption and no <img>: site.js
// creates the viewer image on first open (or reuses one a page still
// carries), and removes its src again on close.

test('the lightbox block ships with no <img>, in the page and in the snippet', async () => {
  for (const file of ['index.html', 'docs/chrome-snippets.html']) {
    const src = (await readFile(file, 'utf8')).replace(/<!--[\s\S]*?-->/g, '');
    const box = /<div id="lightbox"[\s\S]*?<\/div>/.exec(src)?.[0];
    assert.ok(box, `${file} has the lightbox`);
    assert.doesNotMatch(box, /<img\b/, `${file}: the viewer image is created by site.js, not shipped`);
    assert.match(box, /data-lightbox-caption/, `${file}: the caption stays`);
    assert.match(box, /aria-label="Close photo viewer"/, `${file}: the close button stays`);
  }
});

test('the lightbox creates its image on first open, before the caption, and only once', async () => {
  const caption = el();
  const lightbox = el();
  lightbox.classList.add('hidden');
  const inserted = [];
  lightbox.querySelector = (sel) => (sel === '[data-lightbox-caption]' ? caption : null);
  lightbox.insertBefore = (node, ref) => { inserted.push({ node, ref }); };
  const created = [];
  const createElement = (tag) => {
    const img = el({ tagName: tag.toUpperCase() });
    img.removeAttribute = (k) => { if (k === 'src') Reflect.deleteProperty(img, 'src'); };
    created.push(img);
    return img;
  };
  const photo = el({ src: 'res/images/2025/rt25-03.jpg', alt: 'Address at the IAG Roundtable 2025' });
  await load({ ids: { lightbox }, images: [photo], createElement });
  assert.equal(created.length, 0, 'nothing is created before a photo is opened');

  photo.fire('click');
  assert.equal(created.length, 1, 'the first open creates the viewer image');
  assert.equal(inserted.length, 1);
  assert.equal(inserted[0].ref, caption, 'it goes in just before the caption');
  const img = created[0];
  assert.equal(img.src, 'res/images/2025/rt25-03.jpg');
  assert.equal(img.alt, 'Address at the IAG Roundtable 2025');
  assert.equal(caption.textContent, 'Address at the IAG Roundtable 2025');

  lightbox.fire('click', { target: lightbox });
  assert.ok(lightbox.classes.has('hidden'), 'a backdrop click closes it');
  assert.ok(!('src' in img), 'closing removes src');

  photo.fire('click');
  assert.equal(created.length, 1, 'a second open reuses the same image');
  lightbox.fire('click', { target: img });
  assert.ok(!lightbox.classes.has('hidden'), 'a click on the photo itself does not close it');
});

test('the lightbox reuses an <img> a page still carries, and removes src again on close', async () => {
  const lbImg = el();
  lbImg.removeAttribute = (k) => { if (k === 'src') delete lbImg.src; };
  const caption = el();
  const lightbox = el();
  lightbox.classList.add('hidden');
  lightbox.querySelector = (sel) => (sel === 'img' ? lbImg : sel === '[data-lightbox-caption]' ? caption : null);
  const photo = el({ src: 'res/images/2025/rt25-01.jpg', alt: 'Opening address at the IAG Roundtable 2025' });
  await load({ ids: { lightbox }, images: [photo] });
  assert.ok(!('src' in lbImg), 'nothing is set before a photo is opened');

  photo.fire('click');
  assert.equal(lbImg.src, 'res/images/2025/rt25-01.jpg', 'shows the clicked photo');
  assert.equal(lbImg.alt, 'Opening address at the IAG Roundtable 2025');
  assert.equal(caption.textContent, 'Opening address at the IAG Roundtable 2025');
  assert.ok(!lightbox.classes.has('hidden') && lightbox.classes.has('flex'), 'the viewer is open');

  lightbox.fire('click', { target: lightbox });
  assert.ok(lightbox.classes.has('hidden') && !lightbox.classes.has('flex'), 'the viewer is closed');
  assert.ok(!('src' in lbImg), 'closing removes src rather than setting it to an empty string');
});

test('every page carries one labelled report and feedback bar', async () => {
  for (const page of ['index', 'electronics', 'computing', 'power-energy', 'telecommunications', 'biomed']) {
    const html = await readFile(`${page}.html`, 'utf8');
    const bars = [...html.matchAll(/<aside id="feedback-fab"[^>]*>([\s\S]*?)<\/aside>/g)];
    assert.equal(bars.length, 1, `${page}.html has exactly one bar`);
    const [open] = bars[0][0].match(/<aside[^>]*>/);
    assert.match(open, /aria-label="[^"]+"/, `${page}.html: the bar is a named landmark`);
    assert.match(open, /\bhidden\b/, `${page}.html: the bar starts hidden, so it never shows without the script`);
    const body = bars[0][1];
    // Visible text is the accessible name, so the words on the button are the
    // words a voice-control user says. No aria-label may override them.
    const report = /<a href="report\/triple-helix-sri-lanka-2026-final-report\.pdf"[^>]*>([^<]+)<\/a>/.exec(body);
    const feedback = /<a href="https:\/\/forms\.gle\/jpQuNLW1Fi1syV4p6"[^>]*>([^<]+)<\/a>/.exec(body);
    assert.ok(report && /report/i.test(report[1]), `${page}.html: a visibly labelled report link`);
    assert.ok(feedback && /feedback/i.test(feedback[1]), `${page}.html: a visibly labelled feedback link`);
    assert.doesNotMatch(report[0] + feedback[0], /aria-label=/, `${page}.html: no aria-label overrides the visible text`);
    assert.match(body, /<button[^>]*data-fab-close[^>]*aria-label="[^"]+"/, `${page}.html: the dismiss button is named`);
  }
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

test('every bar rule keyed to the homepage hero also covers a track page dark band', async () => {
  const css = await readFile('css/app.css', 'utf8');
  const sels = rules(css).flatMap((r) => r.selectors);
  const hero = sels.filter((s) => s.includes(':has(.chapter-hero)'));
  assert.ok(hero.length >= 7, 'the hero bar rules exist');
  for (const s of hero) {
    const twin = s.replace(':has(.chapter-hero)', ':has(#track-details)');
    assert.ok(sels.includes(twin), `missing track-page twin for ${s}`);
  }
  const js = await readFile('js/site.js', 'utf8');
  assert.match(js, /querySelector\('\.chapter-hero, #track-details'\)/, 'site.js floats the bar over either band');
});

test('the hero is the new report cover: the Venn, the four track chips and the cover rail line', async () => {
  const html = await readFile('index.html', 'utf8');
  const hero = /<section id="home"[\s\S]*?<\/section>/.exec(html)?.[0];
  assert.ok(hero, 'the hero exists');
  assert.doesNotMatch(hero, /hero-photo|hero-helix|<img\b/, 'no photograph and no helix in the hero');
  for (const label of ['INDUSTRY', 'ACADEMIA', 'GOVERNMENT']) assert.match(hero, new RegExp(`>${label}</text>`));
  assert.equal((hero.match(/class="venn-ring /g) || []).length, 3, 'three circles');
  const chips = [...hero.matchAll(/<a class="hero-chip" href="([^"]+)">([^<]+)<\/a>/g)].map((m) => [m[1], m[2]]);
  assert.deepEqual(chips, [
    // Clean URLs: GitHub Pages serves computing.html at /computing.
    ['/biomed', 'Biomedical Engineering'],
    ['/computing', 'Computing'],
    ['/power-energy', 'Power &amp; Energy'],
    ['/electronics', 'Electronics'],
  ]);
  assert.match(hero, /<span>December 2026<\/span><span>Industry-Academia-Government Roundtable<\/span>/);
  assert.match(hero, /One table\./, 'the headline is kept');
  assert.doesNotMatch(html, /1\.9 MB/, 'the new report is 3.8 MB');
  assert.match(html, /\(PDF, 3\.8 MB\)/);
});

test('the Venn draws in only behind js-on, and appears at once under reduced motion and in print', async () => {
  const css = await readFile('css/app.css', 'utf8');
  assert.ok(rules(css).some((r) => r.selectors.includes('.js-on .venn-ring') && /animation/.test(r.body)));
  for (const media of [/prefers-reduced-motion:\s*reduce/, /(^|[\s,(])print([\s,)]|$)/]) {
    const ok = mediaBlocks(css, media).some((b) => rules(b).some((r) => r.selectors.includes('.js-on .venn-ring') && /animation\s*:\s*none/.test(r.body)));
    assert.ok(ok, `venn rings at rest under ${media}`);
  }
});
