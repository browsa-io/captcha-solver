// Prosopo Procaptcha: the widget is found inside its shadow roots, a hidden one is not, Prosopo's refusal is read as a
// refusal, the challenge dialog is told apart by kind, and "solved" is only the widget's own token, never a guess.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { JSDOM } from 'jsdom';
import { load } from './load.mjs';

const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'https://shop.example/' });
for (const k of ['window', 'document', 'location', 'HTMLElement', 'Element', 'getComputedStyle']) {
  Object.defineProperty(globalThis, k, { value: dom.window[k], configurable: true, writable: true });
}
// no layout in jsdom: every element is 100 x 100 unless it (or a parent) carries class "zero"
dom.window.Element.prototype.getBoundingClientRect = function () {
  let z = false;
  for (let e = this; e && !z; e = e.getRootNode().host) z = !!e.closest('.zero');
  return { left: 0, top: 0, x: 0, y: 0, width: z ? 0 : 100, height: z ? 0 : 100, right: 100, bottom: 100, toJSON() {} };
};

const P = await load('src/content/prosopo.ts');
const O = await load('src/lib/origin.ts');
const C = await load('src/lib/config.ts');

// the widget as read from Prosopo's demo on 22 Dec 2026:
// <prosopo-procaptcha> with a shadow root, the checkbox in a second, open shadow root under .prosopo-checkbox
function widget({ hidden = false, token = '', forbidden = false, dialog = '' } = {}) {
  document.body.innerHTML = `<style>*{opacity:1}</style><form><div class="${hidden ? 'zero' : ''}"><prosopo-procaptcha></prosopo-procaptcha></div>
    <input type="hidden" name="procaptcha-response" value="${token}"></form>`;
  const host = document.querySelector('prosopo-procaptcha');
  const root = host.attachShadow({ mode: 'open' });
  root.innerHTML = `<style>*{opacity:1} .prosopo-widget{background-image:none} .drag{}</style><div class="prosopo-widget"><div class="prosopo-checkbox"></div></div>${dialog}`;
  const cbRoot = root.querySelector('.prosopo-checkbox').attachShadow({ mode: 'open' });
  cbRoot.innerHTML = '<style>*{opacity:1}</style>' + (forbidden
    ? '<span><input type="checkbox" aria-label="I am human" disabled><label><span>Forbidden</span><a>FORBIDDEN:<wbr>PROV-84</a></label></span><span aria-live="polite">Forbidden (FORBIDDEN:PROV-84)</span>'
    : '<span><input type="checkbox" aria-label="I am human"><label>I am human</label></span><span aria-live="polite"></span>');
  return host;
}
const tiles = (n) => Array.from({ length: n }, (_, i) => `<div aria-pressed="false"><img src="https://x.example/p${i}.jpg"></div>`).join('');
const IMAGE = `<div role="dialog" aria-label="Image challenge"><p>Select all containing the following: horse</p>${tiles(9)}<div role="button">Next</div></div>`;
const SLIDE = `<div role="dialog" aria-label="Puzzle challenge"><div class="board"><img src="https://x.example/b.jpg">
  <div class="prosopo-puzzle-piece" role="application" style="background-image:url(data:image/png;base64,iVBORw0KGgoAAAA=)"></div></div>
  <button>different puzzle</button></div>`;
const EMPTY = '<div role="dialog" aria-label="Image challenge"></div>';

test('found inside its shadow roots; nothing on an ordinary page or for a hidden widget', () => {
  document.body.innerHTML = '<form><input name="q"></form>';
  assert.equal(P.hosts().length, 0);
  const h = widget();
  assert.equal(P.hosts().length, 1);
  assert.ok(P.checkbox(h), 'the checkbox in the inner shadow root');
  assert.equal(P.dialog(h), null, 'no challenge yet');
  widget({ hidden: true });
  assert.equal(P.checkbox(P.hosts()[0]).getBoundingClientRect().width, 0);
});

test('verdict: solved only on the widget\'s own token', () => {
  assert.equal(P.passed(widget()), false);
  assert.equal(P.passed(widget({ token: 'x'.repeat(20) })), false, 'too short to be a token');
  assert.equal(P.passed(widget({ token: '5' + 'x'.repeat(1100) })), true);
});

test('Prosopo\'s Forbidden / PROV text on a disabled box is a refusal, not a miss', () => {
  assert.match(P.refusal(widget({ forbidden: true })), /PROV-84|Forbidden/);
  assert.equal(P.refusal(widget()), '');
});

test('the dialog: an empty one does not count; image and slide told apart, style sheets ignored', () => {
  assert.equal(P.dialog(widget({ dialog: EMPTY })), null);
  const d = P.dialog(widget({ dialog: IMAGE }));
  assert.equal(P.dialogKind(d), 'image');
  const p = P.imageParts(d);
  assert.equal(p.target, 'horse');
  assert.equal(p.tiles.length, 9);
  assert.ok(p.next);
  const s = P.dialog(widget({ dialog: SLIDE }));
  assert.equal(P.dialogKind(s), 'slide');
  const sp = P.slideParts(s);
  assert.ok(sp.piece && sp.board);
  assert.equal(sp.png, 'iVBORw0KGgoAAAA=');
  const o = P.dialog(widget({ dialog: '<div role="dialog" aria-label="Icon challenge"><p>Click the icons in order</p><img src="a.png"></div>' }));
  assert.equal(P.dialogKind(o), 'other', 'another kind is reported, never guessed');
});

test('the dialog drawn in the page, outside the widget\'s shadow tree (pop-up placement, 25 Dec 2026)', () => {
  const h = widget();
  document.body.insertAdjacentHTML('beforeend', SLIDE);
  const s = P.dialog(h);
  assert.ok(s, 'found in the page');
  assert.equal(P.dialogKind(s), 'slide');
  assert.ok(P.slideParts(s).piece);
});

test('the checkbox frame (24 Dec 2026: the box drawn in js.prosopo.io\'s frame over an in-page placeholder)', () => {
  assert.ok(P.isProsopoFrame('https://js.prosopo.io/js/checkbox-frame.html#n=5297475f57595d41ea8a607'));
  assert.equal(P.isProsopoFrame('https://js.prosopo.io.evil.example/js/checkbox-frame.html'), false);
  assert.equal(P.isProsopoFrame('http://js.prosopo.io/js/checkbox-frame.html'), false);
});

test('only Prosopo\'s own scripts make it verified; registered as a credits kind', () => {
  assert.ok(O.providerScripts('prosopo', ['https://js.prosopo.io/js/procaptcha.bundle.js']));
  assert.equal(O.providerScripts('prosopo', ['https://prosopo.io.evil.example/x.js']), false);
  assert.equal(O.providerScripts('prosopo', ['https://shop.example/prosopo.js']), false);
  assert.ok(C.KINDS.includes('prosopo'));
  assert.equal(C.KIND_INFO.prosopo.credits, true);
});
