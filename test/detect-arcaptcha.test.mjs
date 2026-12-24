// ARCaptcha: the widget is found by its own markup, a hidden or absent one is not, and "solved" is only the widget's
// own accepted state (tick image shown, pop-up gone, token in the form), never a guess.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { JSDOM } from 'jsdom';
import { load } from './load.mjs';

const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'https://shop.example/' });
for (const k of ['window', 'document', 'location', 'HTMLElement', 'Element', 'getComputedStyle']) {
  Object.defineProperty(globalThis, k, { value: dom.window[k], configurable: true, writable: true });
}
// no layout in jsdom: every element is 100 x 100 unless it carries class "zero"
dom.window.Element.prototype.getBoundingClientRect = function () {
  const z = this.classList.contains('zero');
  return { left: 0, top: 0, x: 0, y: 0, width: z ? 0 : 100, height: z ? 0 : 100, right: 100, bottom: 100, toJSON() {} };
};

const A = await load('src/content/arcaptcha.ts');
const O = await load('src/lib/origin.ts');
const C = await load('src/lib/config.ts');

const html = ({ tick = false, token = '', open = false, hidden = false } = {}) => `
<style>*{opacity:1}</style>
<div id="arcaptcha-widget-1" class="${hidden ? 'zero' : ''}"><div id="arc-checkbox" class="${hidden ? 'zero' : ''}"></div>
  <img id="checked-in-the-box" class="${tick ? '' : 'zero'}"><input name="arcaptcha-token" value="${token}"></div>
${open ? `<div id="arcaptcha_full_body_container"><div id="guide">Please click each image containing a <span>life boat</span></div>
  ${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => `<div class="challenge-image"><img src="https://x.example/p${i}.jpg"></div>`).join('')}
  <button id="submit-btn">Confirm</button></div>` : ''}`;
const set = (o) => { document.body.innerHTML = html(o); return A.state(); };

test('nothing on an ordinary page, nothing for a hidden widget', () => {
  document.body.innerHTML = '<form><input name="q"></form>';
  assert.equal(A.present(), false);
  set({ hidden: true });
  assert.equal(A.present(), false);
});

test('the tick box is a challenge to answer; the open grid is read with its target and nine pictures', () => {
  set();
  assert.equal(A.present(), true);
  const s = set({ open: true });
  assert.equal(s.target, 'life boat');
  assert.equal(s.tiles.length, 9);
  assert.ok(s.confirm);
  assert.equal(A.present(), true);
});

test('verdict: solved only on tick shown + pop-up gone + a long token', () => {
  assert.equal(A.passed(set({ tick: true, token: 'x'.repeat(30) })), true);
  assert.equal(A.present(), false);
  assert.equal(A.passed(set({ tick: true, token: 'x'.repeat(30), open: true })), false, 'pop-up still open');
  assert.equal(A.passed(set({ tick: false, token: 'x'.repeat(30) })), false, 'no tick image: a token alone is not a pass');
  assert.equal(A.passed(set({ tick: true, token: 'short' })), false, 'token too short');
  assert.equal(A.passed(set({ open: true })), false);
});

test('only the vendor\'s own scripts make it verified', () => {
  assert.ok(O.providerScripts('arcaptcha', ['https://widget.arcaptcha.co/1/api.js']));
  assert.ok(O.providerScripts('arcaptcha', ['https://widget.arcaptcha.ir/1/api.js']));
  assert.equal(O.providerScripts('arcaptcha', ['https://arcaptcha.co.evil.example/api.js']), false);
  assert.equal(O.providerScripts('arcaptcha', ['https://shop.example/arcaptcha.js']), false);
});

test('registered, credits kind', () => {
  assert.ok(C.KINDS.includes('arcaptcha'));
  assert.equal(C.KIND_INFO.arcaptcha.credits, true);
});
