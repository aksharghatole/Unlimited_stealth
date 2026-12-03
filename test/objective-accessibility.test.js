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
