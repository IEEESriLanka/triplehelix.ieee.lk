// Theme control. The attribute is data-theme on <html>: "light" or "night".
//
// THEME_BOOT is the text each page inlines in its <head> as a classic,
// blocking <script>, so the attribute is set before first paint. It must stay
// self-contained: no module syntax, no outside references.
// Resolution order: stored choice, then prefers-color-scheme, then light.
// Every storage access sits in its own try/catch, so a private-mode throw
// cannot stop the attribute from being set.
export const THEME_BOOT = `(function () {
  var t = null;
  try {
    var s = window.localStorage.getItem('theme');
    if (s === 'light' || s === 'night') t = s;
  } catch (e) {}
  if (!t) {
    try {
      t = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'night' : 'light';
    } catch (e) {
      t = 'light';
    }
  }
  document.documentElement.setAttribute('data-theme', t);
})();`;

// Applies and persists a theme. opts exists for tests and for callers that
// need to pass their own document or storage; real pages pass nothing.
export function setTheme(next, opts = {}) {
  if (next !== 'light' && next !== 'night') return;
  const doc = opts.doc || globalThis.document;
  if (doc && doc.documentElement) {
    if (doc.documentElement.dataset) doc.documentElement.dataset.theme = next;
    else doc.documentElement.setAttribute('data-theme', next);
  }
  try {
    if (opts.storageThrows) throw new Error('SecurityError');
    const storage = opts.storage || globalThis.localStorage;
    if (storage) storage.setItem('theme', next);
  } catch (e) {}
}

// REVEAL_BOOT is inlined in <head> right after THEME_BOOT (same classic,
// blocking <script>). It sets js-on before first paint so reveal elements
// never flash visible then hide. It is self-expiring: if js/site.js never
// arrives (404, blocked, syntax error) the timer removes js-on and every
// .reveal element returns to its natural visible state. site.js clears the
// timer when it initialises. Self-contained, no module syntax.
export const REVEAL_BOOT = `(function () {
  var root = document.documentElement;
  root.classList.add('js-on');
  window.__revealTimer = setTimeout(function () {
    window.__revealGaveUp = true;
    root.classList.remove('js-on');
  }, 2500);
})();`;
