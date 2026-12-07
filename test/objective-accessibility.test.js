import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('objective updates are announced politely to assistive technology', async () => {
  const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  assert.match(html, /id="objective-text"[^>]*role="status"/);
  assert.match(html, /id="objective-text"[^>]*aria-live="polite"/);
  assert.match(html, /id="objective-text"[^>]*aria-atomic="true"/);
});


test('security state changes are announced politely to assistive technology', async () => {
  const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  assert.match(html, /id="hud-status"[^>]*role="status"/);
  assert.match(html, /id="hud-status"[^>]*aria-live="polite"/);
  assert.match(html, /id="hud-status"[^>]*aria-atomic="true"/);
});

test('archive dialog keeps keyboard focus within the modal', async () => {
  const source = await readFile(new URL('../js/main.js', import.meta.url), 'utf8');
  assert.match(source, /journal\.addEventListener\('keydown'/);
  assert.match(source, /e\.key !== 'Tab'/);
  assert.match(source, /e\.preventDefault\(\)/);
  assert.match(source, /last\.focus\(\)/);
  assert.match(source, /first\.focus\(\)/);
});


test('archive controls expose their keyboard shortcuts to assistive technology', async () => {
  const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  assert.match(html, /id="journal-open"[^>]*aria-keyshortcuts="J"/);
  assert.match(html, /id="journal-close"[^>]*aria-keyshortcuts="J Escape"/);
});
