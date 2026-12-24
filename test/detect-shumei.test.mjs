// Shumei slider: the widget is found by its own markup and only the slide mode is solved; the verdict is the bar's
// own accepted state; the vendor's hosts only. Pages that mention Shumei or copy its class names are not its widget.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { JSDOM } from 'jsdom';
import { load } from './load.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const page = (name) => new JSDOM(fs.readFileSync(path.join(here, 'fixtures', name), 'utf8'), { url: 'https://shop.example/page' });
const boot = new JSDOM('<!doctype html><html><body></body></html>', { url: 'https://shop.example/' });
for (const k of ['window', 'document', 'location', 'HTMLElement', 'Element', 'getComputedStyle']) {
  Object.defineProperty(globalThis, k, { value: boot.window[k], configurable: true, writable: true });
}
const S = await load('src/content/shumei.ts');
const O = await load('src/lib/origin.ts');
const C = await load('src/lib/config.ts');

const widget = (mode, bar = '') => `<div class="shumei_captcha_wrapper ${mode}"><div class="shumei_captcha_img_wrapper">`
  + '<img class="shumei_captcha_loaded_img_bg" src="https://castatic.fengkongcloud.cn/a/bg.jpg"><img class="shumei_captcha_loaded_img_fg" src="https://castatic.fengkongcloud.cn/a/fg.png"></div>'
  + `<div class="shumei_captcha_slide_wrapper ${bar}"><div class="shumei_captcha_slide_btn"></div></div></div>`;
const shown = (doc) => { globalThis.getComputedStyle = () => ({ visibility: 'visible', display: 'block', opacity: '1' }); for (const e of doc.querySelectorAll('.shumei_captcha_slide_btn')) e.getBoundingClientRect = () => ({ left: 0, top: 0, width: 40, height: 40 }); return doc; };

test('Shumei: nothing on ordinary pages', () => {
  for (const f of ['plain-login.html', 'article-about-captchas.html', 'checkout-form.html', 'fake-widgets.html', 'heavy.html', 'blank.html']) {
    assert.deepEqual(S.roots(page(f).window.document), [], f);
  }
});

test('Shumei: the widget, its mode and the accepted state', () => {
  const d = shown(new JSDOM(widget('mode-slide') + widget('mode-select', 'select_success') + widget('mode-slide', 'slide_success')).window.document);
  const rs = S.roots(d);
  assert.equal(rs.length, 3);
  assert.deepEqual(rs.map((r) => S.isSlide(r)), [true, false, true]);
  assert.deepEqual(rs.map((r) => S.passed(r)), [false, true, true]);
  assert.equal(S.active(d), rs[0], 'the first widget that has not passed');
});

test('Shumei: a hidden widget is not found; a passed one is not active', () => {
  const d = new JSDOM(widget('mode-slide')).window.document;     // no size: not drawn
  assert.equal(S.active(d), null);
  assert.equal(S.active(shown(new JSDOM(widget('mode-slide', 'slide_success')).window.document)), null);
});

test('Shumei: solved only on the widget\'s own state, never on a rejected or unfinished bar', () => {
  const r = new JSDOM(widget('mode-slide', 'slide_fail')).window.document.querySelector('.shumei_captcha_wrapper');
  assert.equal(S.passed(r), false);
  r.querySelector('.shumei_captcha_slide_wrapper').classList.add('slide_success');
  assert.equal(S.passed(r), true);
  assert.equal(S.passed(new JSDOM('<div class="shumei_captcha_wrapper mode-slide"><div class="slide_success"></div></div>').window.document.querySelector('.shumei_captcha_wrapper')), false, 'a success class elsewhere is not the bar');
});

test('Shumei: only Shumei\'s hosts count; the kind is in the lists as a new, unlisted type', () => {
  assert.ok(O.providerScripts('smslide', ['https://castatic.fengkongcloud.cn/pr/v1.0.4/captcha-sdk.min.js']));
  assert.equal(O.providerScripts('smslide', ['https://fengkongcloud.cn.evil.example/sdk.js']), false);
  assert.ok(O.fileAllowed('smslide', 'https://castatic.fengkongcloud.cn/a/bg.jpg'));
  assert.equal(O.fileAllowed('smslide', 'http://castatic.fengkongcloud.cn/a/bg.jpg'), false);
  assert.equal(O.fileAllowed('smslide', 'https://shop.example/fengkongcloud.cn/a.jpg'), false);
  assert.ok(C.KINDS.includes('smslide'));
});
