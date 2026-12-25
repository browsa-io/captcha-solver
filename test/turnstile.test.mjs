// Turnstile: the widget frame's element ids are random since 2026, so its verdict comes from the message the frame
// posts to its page ("complete" with a token, or "fail"), relayed back to the frame. Solved only on that "complete".
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { JSDOM } from 'jsdom';
import { load } from './load.mjs';

const boot = new JSDOM('<!doctype html><html><body></body></html>', { url: 'https://shop.example/' });
for (const k of ['window', 'document', 'location', 'HTMLElement', 'Element', 'getComputedStyle']) {
  Object.defineProperty(globalThis, k, { value: boot.window[k], configurable: true, writable: true });
}
const TS = await load('src/content/turnstile.ts');
const C = await load('src/lib/config.ts');
const CF = 'https://challenges.cloudflare.com';
const msg = (event, extra = {}) => ({ source: 'cloudflare-challenge', widgetId: 'cf-chl-widget-a1', event, ...extra });

test('Turnstile verdict: solved only on "complete" with a token, from Cloudflare', () => {
  assert.equal(TS.relayed(CF, msg('complete', { token: '0.' + 'x'.repeat(300) })), 'success');
  assert.equal(TS.relayed(CF, msg('complete', { token: 'XXXX.DUMMY.TOKEN.XXXX' })), 'success', "Cloudflare's test-key token");
  assert.equal(TS.relayed(CF, msg('complete', { token: '' })), '', 'complete without a token');
  assert.equal(TS.relayed(CF, msg('complete')), '', 'complete with no token field');
  assert.equal(TS.relayed(CF, msg('fail')), 'fail');
  assert.equal(TS.relayed(CF, msg('tokenExpired')), 'fail');
  for (const e of ['init', 'interactiveBegin', 'interactiveEnd', 'food', 'translationInit']) assert.equal(TS.relayed(CF, msg(e)), '', e);
});

test('Turnstile verdict: messages from anyone else are ignored', () => {
  const ok = msg('complete', { token: 'x'.repeat(40) });
  assert.equal(TS.relayed('https://shop.example', ok), '', 'the page itself');
  assert.equal(TS.relayed('https://challenges.cloudflare.com.evil.example', ok), '');
  assert.equal(TS.relayed('http://challenges.cloudflare.com', ok), '', 'not https');
  assert.equal(TS.relayed(CF, { ...ok, source: 'other' }), '');
  assert.equal(TS.relayed(CF, null), '');
  assert.equal(TS.relayed(CF, 'complete'), '');
});

test('Turnstile: free, needs Trusted input (script-made clicks are ignored by the checkbox)', () => {
  assert.equal(C.KIND_INFO.turnstile.credits, false);
  assert.equal(C.KIND_INFO.turnstile.trusted, true);
  assert.equal(C.gate({ ...C.DEFAULTS, apiKey: 'k', types: { ...C.DEFAULTS.types, turnstile: true } }, 'turnstile', 'shop.example'), 'needs_trusted');
});
