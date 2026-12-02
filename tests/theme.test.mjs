import test from 'node:test';
import assert from 'node:assert/strict';
import { THEME_BOOT, setTheme } from '../js/theme.js';

function fakeDoc() {
  const el = { dataset: {} };
  el.setAttribute = (name, value) => {
    if (name === 'data-theme') el.dataset.theme = value;
  };
  return { documentElement: el };
}

// Evaluate the inlined snippet exactly as a browser would: as a standalone
// function body with only document and window in scope.
function runBoot({ doc, stored = null, prefersDark = false, storageThrows = false, noMatchMedia = false }) {
  const win = {
    matchMedia: noMatchMedia ? undefined : (q) => ({ matches: q === '(prefers-color-scheme: dark)' && prefersDark }),
  };
  Object.defineProperty(win, 'localStorage', {
    get() {
      if (storageThrows) throw new Error('SecurityError');
      return { getItem: (k) => (k === 'theme' ? stored : null) };
    },
  });
  new Function('document', 'window', THEME_BOOT)(doc, win);
}

test('resolves to night when the system prefers dark and nothing is stored', () => {
  const doc = fakeDoc(); runBoot({ doc, stored: null, prefersDark: true });
  assert.equal(doc.documentElement.dataset.theme, 'night');
});

test('a stored choice beats the system preference', () => {
  const doc = fakeDoc(); runBoot({ doc, stored: 'light', prefersDark: true });
  assert.equal(doc.documentElement.dataset.theme, 'light');
});

test('a stored night choice beats a light system preference', () => {
  const doc = fakeDoc(); runBoot({ doc, stored: 'night', prefersDark: false });
  assert.equal(doc.documentElement.dataset.theme, 'night');
});

test('an unrecognised stored value is ignored', () => {
  const doc = fakeDoc(); runBoot({ doc, stored: 'sepia', prefersDark: true });
  assert.equal(doc.documentElement.dataset.theme, 'night');
});

test('falls back to light when localStorage throws', () => {
  const doc = fakeDoc();
  runBoot({ doc, storageThrows: true, prefersDark: false });
  assert.equal(doc.documentElement.dataset.theme, 'light');
});

test('still honours the system preference when localStorage throws', () => {
  const doc = fakeDoc();
  runBoot({ doc, storageThrows: true, prefersDark: true });
  assert.equal(doc.documentElement.dataset.theme, 'night');
});

test('falls back to light when matchMedia is missing', () => {
  const doc = fakeDoc();
  runBoot({ doc, noMatchMedia: true });
  assert.equal(doc.documentElement.dataset.theme, 'light');
});

test('boot snippet is standalone: no import or export syntax', () => {
  assert.doesNotMatch(THEME_BOOT, /\b(import|export)\b/);
});

test('setTheme does not throw when localStorage is blocked', () => {
  assert.doesNotThrow(() => setTheme('night', { storageThrows: true }));
});

test('setTheme sets the attribute and persists the choice', () => {
  const doc = fakeDoc(); const saved = {};
  setTheme('night', { doc, storage: { setItem: (k, v) => { saved[k] = v; } } });
  assert.equal(doc.documentElement.dataset.theme, 'night');
  assert.equal(saved.theme, 'night');
});

test('setTheme still applies the attribute when storage is blocked', () => {
  const doc = fakeDoc();
  setTheme('night', { doc, storageThrows: true });
  assert.equal(doc.documentElement.dataset.theme, 'night');
});

test('setTheme rejects values other than light and night', () => {
  const doc = fakeDoc();
  setTheme('night', { doc, storageThrows: true });
  setTheme('purple', { doc, storageThrows: true });
  assert.equal(doc.documentElement.dataset.theme, 'night');
});
