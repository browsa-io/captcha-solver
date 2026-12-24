// CaptchaFox: the widget is found on a fixture, a hidden one is not, and the verdict is the widget's own accepted
// state only (box checked AND token present).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { JSDOM } from 'jsdom';
import { load } from './load.mjs';

const boot = new JSDOM('<!doctype html><html><body></body></html>', { url: 'https://shop.example/' });
for (const k of ['window', 'document', 'location', 'HTMLElement', 'Element', 'getComputedStyle', 'CSS']) {
  Object.defineProperty(globalThis, k, { value: boot.window[k], configurable: true, writable: true });
}
const F = await load('src/content/captchafox.ts');
const C = await load('src/lib/config.ts');

const html = (checked, token, extra = '') => `<form><div id="cf-widget-ab12"><div class="cf-button"><div class="cf-checkbox" role="checkbox" aria-checked="${checked}"></div></div></div>
<input type="hidden" name="cf-captcha-response" value="${token}">${extra}</form>`;
const doc = (h) => new JSDOM(`<body>${h}</body>`, { url: 'https://shop.example/' }).window.document;

test('detection: the widget is found, a lookalike without the checkbox is not', () => {
  assert.equal(F.widgets(doc(html('false', ''))).length, 1);
  assert.equal(F.widgets(doc('<div id="cf-widget-x"></div><div class="cf-checkbox"></div>')).length, 0);
});

test('verdict: accepted only when checked and the token is filled', () => {
  const p = (c, t) => { const d = doc(html(c, t)); return F.parts(F.widgets(d)[0], d); };
  assert.equal(F.accepted(p('false', '')), false);
  assert.equal(F.accepted(p('true', '')), false, 'checked without a token is not a pass');
  assert.equal(F.accepted(p('false', 'tok')), false, 'a token without the box checked is not a pass');
  assert.equal(F.accepted(p('true', 'tok')), true);
});

test('a free kind: no credits; listed only once measured', () => {
  assert.equal(C.KIND_INFO.captchafox.credits, false);
  assert.ok(C.KINDS.includes('captchafox'));
});
