// Press & hold (HUMAN): the visible button is found next to hidden decoys, and the page after a hold counts as
// through only when the check, HUMAN's "check your internet connection" fallback and a bare refusal are all absent.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { JSDOM } from 'jsdom';
import { load } from './load.mjs';

const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'https://www.walmart.com/blocked' });
const w = dom.window;
for (const k of ['window', 'document', 'location', 'HTMLElement', 'Element', 'getComputedStyle']) {
  Object.defineProperty(globalThis, k, { value: w[k], configurable: true, writable: true });
}
// jsdom has no layout and no innerText: a box for anything not display:none, innerText as its text (and no
// default opacity, so the visible button says opacity:1)
w.HTMLElement.prototype.getBoundingClientRect = function () {
  const shown = this.style.display !== 'none', w = Number(this.dataset.w || 120), h = Number(this.dataset.h || 40);
  return { left: 10, top: 20, width: shown ? w : 0, height: shown ? h : 0, right: 0, bottom: 0, x: 10, y: 20 };
};
Object.defineProperty(w.HTMLElement.prototype, 'innerText', { get() { return this.textContent; }, configurable: true });

const P = await load('src/content/presshold.ts');
const C = await load('src/lib/config.ts');
const F = await load('src/lib/config.ts', { target: 'firefox' });
const page = (html) => { document.body.innerHTML = html; };

test('Press & hold: the visible button, not the hidden decoys; nothing on ordinary pages', () => {
  page('<p>Robot or human? An article about press and hold checks.</p>');
  assert.equal(P.holdButton(), null);
  page('<div id="px-captcha"><div role="button" aria-label="decoy" style="display:none"></div>'
    + '<div role="button" aria-label="Press &amp; Hold Human Challenge" id="real" style="opacity:1"></div></div>');
  assert.equal(P.holdButton()?.el.id, 'real');
  // 24 Dec, Walmart: the "Accessible challenge" icon (40 x 40) comes first, beside the button; it must never be held
  page('<div id="px-captcha"><a role="button" aria-label="Accessible challenge" data-w="40" data-h="40" style="opacity:1"></a>'
    + '<div role="button" aria-label="Accessible challenge" data-w="200" style="opacity:1"></div>'
    + '<div role="button" aria-label="Press &amp; Hold Human Challenge" id="real" data-w="240" data-h="100" style="opacity:1"></div></div>');
  assert.equal(P.holdButton()?.el.id, 'real');
  // the check sits in the container's own shadow root (closed on Walmart), not under it
  page('<div id="px-captcha"></div>');
  const sr = document.getElementById('px-captcha').attachShadow({ mode: 'open' });
  sr.innerHTML = '<div role="button" aria-label="Press &amp; Hold Human Challenge" id="inshadow" data-w="238" data-h="100" style="opacity:1"></div>';
  assert.equal(P.holdButton()?.el.id, 'inshadow');
  page('<div id="px-captcha"><a role="button" aria-label="Accessible challenge" data-w="40" data-h="40" style="opacity:1"></a></div>');
  assert.equal(P.holdButton(), null, 'the icon alone is not the button');
  page('<div id="px-captcha"><div role="button" style="display:none"></div></div>');
  assert.equal(P.holdButton(), null, 'only hidden decoys');
});

test('Press & hold: the page after the hold says whether it is through', () => {
  page('<div id="px-captcha"></div>');
  assert.equal(P.stillBlocked(), 'new_puzzle');
  page('<h1>Before we continue...</h1><p>Please check your internet connection or disable your ad-blocker.</p>');
  assert.equal(P.stillBlocked(), 'hold_failed', 'HUMAN drew its fallback: the check never loaded');
  page('Forbidden 18.1a2b3c');
  assert.equal(P.stillBlocked(), 'refused_by_site');
  page('<main><h1>Results for "paper towels"</h1><p>' + 'Paper towels, 12 rolls. '.repeat(30) + '</p></main>');
  assert.equal(P.stillBlocked(), '');
  page('<main>Forbidden fruit: ' + 'a long article about apples. '.repeat(20) + '</main>');
  assert.equal(P.stillBlocked(), '', 'a page that only starts with the word is not a refusal');
});

test('Press & hold needs Trusted input, and never runs in Firefox', () => {
  const cfg = (o) => C.merge(C.DEFAULTS, { apiKey: 'k', types: { presshold: true }, ...o });
  assert.equal(C.gate(cfg({}), 'presshold', 'www.walmart.com'), 'needs_trusted', 'the notice tells the person to switch it on');
  assert.equal(C.gate(cfg({ trustedInput: true }), 'presshold', 'www.walmart.com'), '');
  assert.equal(F.gate(F.merge(F.DEFAULTS, { apiKey: 'k', types: { presshold: true }, trustedInput: true }), 'presshold', 'www.walmart.com'), 'no_trusted');
  assert.equal(F.listed('presshold'), false);
});

test('Press & hold: a refused hold gets one fresh hold, never a third', () => {
  assert.equal(P.afterHold(1, ''), 'solved');
  assert.equal(P.afterHold(1, 'new_puzzle'), 'retry', 'the check is back after the first hold: hold once more');
  assert.equal(P.afterHold(2, 'new_puzzle'), 'failed', 'refused twice: the end');
  assert.equal(P.afterHold(2, ''), 'solved');
  assert.equal(P.afterHold(1, 'hold_failed'), 'failed', "HUMAN's fallback has no button to hold");
  assert.equal(P.afterHold(1, 'refused_by_site'), 'failed');
});

test('Press & hold: a hold ends when full, when the check goes, or at 13 s; the retry is a plain 10 to 12 s hold', () => {
  assert.equal(P.letGo(4, true, false, 0), true, 'first hold: let go when the bar is full');
  assert.equal(P.letGo(12.9, false, false, 0), false);
  assert.equal(P.letGo(13, false, false, 0), true, 'never the old 25 s');
  assert.equal(P.letGo(2, false, true, 0), true, 'the check went away');
  assert.equal(P.letGo(5, true, false, 11), false, 'retry: full early is held on to the plain length');
  assert.equal(P.letGo(11, true, false, 11), true);
  assert.equal(P.letGo(11.5, false, false, 11), false, 'not full yet at the plain length: on to full or 13 s');
  assert.equal(P.letGo(13, false, false, 11), true);
});
