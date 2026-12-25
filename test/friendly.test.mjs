// Friendly Captcha: version 1 is found in the page and version 2 by its frame; a hidden or v2 outer div is not taken
// as version 1; the verdict is the widget's own done state only (v1: solution AND frc-success; v2: state-completed
// AND checked); its error, expired and headless states are read as such.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { JSDOM } from 'jsdom';
import { load } from './load.mjs';

const boot = new JSDOM('<!doctype html><html><body></body></html>', { url: 'https://shop.example/' });
for (const k of ['window', 'document', 'location', 'HTMLElement', 'Element', 'getComputedStyle', 'CSS']) {
  Object.defineProperty(globalThis, k, { value: boot.window[k], configurable: true, writable: true });
}
const F = await load('src/content/friendly.ts');
const C = await load('src/lib/config.ts');

const TOKEN = 'AQQA._yndJcnyVAAMn5v-Xs1pZjf1snyg2_vZfNqfta';
// friendly-challenge 0.9.x markup
const v1 = (value, cls = '', button = 'Click to start verification') => `<form><div class="frc-captcha" data-sitekey="FCM">
<div class="frc-container ${cls}"><div class="frc-content"><span class="frc-text">x</span>${button ? `<button type="button" class="frc-button">${button}</button>` : ''}</div></div>
<input type="hidden" name="frc-captcha-solution" class="frc-captcha-solution" value="${value}"></div></form>`;
// @friendlycaptcha/sdk: the outer div in the page, and the frame's own document
const v2outer = '<div class="frc-captcha"><iframe class="frc-i-widget" src="https://global.frcapi.com/api/v2/captcha/widget?sitekey=X"></iframe><input type="hidden" name="frc-captcha-response" value=".UNACTIVATED"></div>';
const v2frame = (state, checked = 'false') => `<div class="main state-${state}"><button class="button" role="checkbox" aria-checked="${checked}" aria-label="I am human"></button></div>`;
const doc = (h) => new JSDOM(`<body>${h}</body>`, { url: 'https://shop.example/' }).window.document;
const s1 = (h) => { const d = doc(h); return F.v1Parts(F.v1Widgets(d)[0]).state; };
const s2 = (h) => F.v2Parts(doc(h)).state;

test('detection: v1 in the page, v2 by its frame address; the v2 outer div is not v1', () => {
  assert.equal(F.v1Widgets(doc(v1('.UNSTARTED'))).length, 1);
  assert.equal(F.v1Widgets(doc(v2outer)).length, 0);
  assert.equal(F.v1Widgets(doc('<div class="frc-captcha-like"></div>')).length, 0);
  assert.ok(F.isFrcFrame('https://global.frcapi.com/api/v2/captcha/widget?sitekey=X'));
  assert.ok(F.isFrcFrame('https://eu.frcapi.com/api/v2/captcha/widget?origin=y'));
  assert.ok(!F.isFrcFrame('https://global.frcapi.com/api/v2/captcha/agent?origin=x'));
  assert.ok(!F.isFrcFrame('https://evil.example/frcapi.com/api/v2/captcha/widget'));
  assert.ok(!F.isFrcFrame('http://global.frcapi.com/api/v2/captcha/widget'));
});

test('v1 states: start, running, done only with a solution and frc-success, error, expired, headless', () => {
  assert.equal(s1(v1('.UNSTARTED')), 'start');
  assert.equal(s1(v1('.UNFINISHED', '', '')), 'running');
  assert.equal(s1(v1('.FETCHING', '', '')), 'running');
  assert.equal(s1(v1(TOKEN, 'frc-success', '')), 'done');
  assert.equal(s1(v1(TOKEN, '', '')), 'running', 'a value without the success mark is not a pass');
  assert.equal(s1(v1('.ERROR', 'frc-error', 'Retry')), 'error');
  assert.equal(s1(v1('.EXPIRED', 'frc-error', 'Restart')), 'expired');
  assert.equal(s1(v1('.HEADLESS_ERROR', 'frc-error', '')), 'refused');
});

test('v2 states: done only on state-completed with the box checked', () => {
  assert.equal(s2(v2frame('unactivated')), 'start');
  assert.equal(s2(v2frame('solving')), 'running');
  assert.equal(s2(v2frame('completed', 'false')), 'running');
  assert.equal(s2(v2frame('completed', 'true')), 'done');
  assert.equal(s2(v2frame('error')), 'error');
  assert.equal(s2(v2frame('expired')), 'expired');
  assert.equal(s2('<div>nothing</div>'), 'running');
});

test('tokens: the widget placeholders are not solutions', () => {
  for (const v of ['.UNSTARTED', '.UNACTIVATED', '.FETCHING', '.ERROR', '', 'short']) assert.equal(F.tokenOk(v), false, v);
  assert.equal(F.tokenOk(TOKEN), true);
});

test('a free kind: no credits', () => {
  assert.equal(C.KIND_INFO.friendly.credits, false);
  assert.ok(C.KINDS.includes('friendly'));
});
