// GeeTest v4 "bind" (pop-up) mode: the panel opens by itself, there is no "Click to verify" button.
// A visible panel counts as the widget; the hidden panel that button mode keeps in the page does not.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { JSDOM } from 'jsdom';
import { load } from './load.mjs';

const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'https://shop.example/' });
for (const k of ['window', 'document', 'location', 'HTMLElement', 'Element', 'getComputedStyle']) {
  Object.defineProperty(globalThis, k, { value: dom.window[k], configurable: true, writable: true });
}
// jsdom has no layout: an element is 100 x 40 unless it (or a parent) says data-off
dom.window.Element.prototype.getBoundingClientRect = function () {
  const off = !!this.closest('[data-off]');
  return { x: 0, y: 0, left: 0, top: 0, right: 100, bottom: 40, width: off ? 0 : 100, height: off ? 0 : 40 };
};

const G4 = await load('src/content/geetest4.ts');
// jsdom reads an unset opacity as 0, so every element gets one
const set = (html) => { document.body.innerHTML = '<style>*{opacity:1}</style>' + html; };
const panel = (off = '') => `<div class="geetest_box" ${off}><div class="geetest_subitem geetest_slide"></div></div>`;
const button = '<div class="geetest_btn_click">Click to verify</div>';

test('bind mode: a visible panel with no button is a widget', () => {
  set(panel());
  assert.equal(G4.bindPanel(), true);
  assert.equal(G4.panelOpen(), true);
  assert.equal(G4.panelKind(), 'geetest');
});

test('a hidden panel is not a widget', () => {
  set(panel('data-off'));
  assert.equal(G4.bindPanel(), false);
  assert.equal(G4.panelOpen(), false);
  set('');
  assert.equal(G4.bindPanel(), false);
});

test('button mode is unchanged: the button is the widget, an opened panel is not bind mode', () => {
  set(button + panel('data-off'));
  assert.equal(G4.bindPanel(), false);
  set(button + panel());
  assert.equal(G4.bindPanel(), false);
  assert.equal(G4.panelOpen(), true);
});

test('bind verdict: a panel still open is not a pass; a closed one with an error showing is not either', async () => {
  set(panel());
  assert.equal(await G4.closedClean(), false);
  set('<div class="geetest_box_error">Network failure</div>');
  assert.equal(await G4.closedClean(), false);
});

test('bind verdict: panel gone, no error, none back after 2 s is a pass', async () => {
  set('');
  assert.equal(await G4.closedClean(), true);
});

test('bind verdict: a panel that comes back after closing is not a pass', async () => {
  set('');
  setTimeout(() => set(panel()), 800);
  assert.equal(await G4.closedClean(), false);
});
