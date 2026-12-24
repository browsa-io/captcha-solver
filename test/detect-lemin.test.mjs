// Lemin (0.5.x): the widget is found by its own markup and a solve is called solved only on the widget's own
// accepted state (box class `checked` and a long lemin_answer). Pages that mention it are left alone.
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

const L = await load('src/content/lemin.ts');
const O = await load('src/lib/origin.ts');
const C = await load('src/lib/config.ts');
const shown = (el) => !!el && el.style.display !== 'none';       // jsdom has no layout: "on screen" is not display:none
const html = (cls = '', answer = '', popup = true, hidden = false) =>
  `<div id="lemin-cropped-captcha"><div id="Ab12CdEflemin-captcha-input-box" class="lemin-captcha-input-box ${cls}" style="display:${hidden ? 'none' : 'flex'}">`
  + '<a class="lemin-captcha-checkbox"></a></div><input type="hidden" name="lemin_answer" value="' + answer + '"></div>'
  + (popup ? '<div class="lemin-captcha-popup"><div id="Ab12CdEfimage-area"><img src="https://s3.example/a/b.png?sig=1"></div>'
    + '<div id="Ab12CdEfpieces"><div></div></div></div>' : '');
const doc = (h) => new JSDOM(h).window.document;

test('Lemin: nothing on ordinary pages', () => {
  for (const f of ['plain-login.html', 'article-about-captchas.html', 'checkout-form.html', 'fake-widgets.html', 'heavy.html', 'blank.html']) {
    const d = page(f).window.document;
    assert.equal(L.box(d, shown), null, f);
    assert.equal(L.passed(d), false, f);
    assert.equal(L.parts(d, shown), null, f);
  }
});

test('Lemin: the widget, its pop-up and a hidden widget', () => {
  const d = doc(html());
  assert.ok(L.box(d, shown));
  const p = L.parts(d, shown);
  assert.ok(p && p.win.id.endsWith('image-area') && p.key === 'https://s3.example/a/b.png'.slice(-40));
  assert.equal(L.box(doc(html('', '', true, true)), shown), null, 'a widget that is not on screen is not found');
  assert.equal(L.parts(doc(html('', '', false)), shown), null, 'no pop-up yet: nothing to drag');
});

test('Lemin verdict: only the box class AND a long answer count', () => {
  const long = 'x'.repeat(80);
  assert.equal(L.passed(doc(html('checked', long))), true);
  assert.equal(L.passed(doc(html('', long))), false, 'answer without the checked box');
  assert.equal(L.passed(doc(html('checked', ''))), false, 'checked box without an answer');
  assert.equal(L.passed(doc(html('checked', 'x'.repeat(60)))), false, 'a short answer');
  assert.equal(L.passed(doc(html('not-checked', long))), false, 'a look-alike class');
});

test('Lemin: provider scripts are Lemin\'s own hosts only; the kind is listed (measured)', () => {
  assert.ok(O.providerScripts('lemin', ['https://api.leminnow.com/captcha/v1/cropped/CROPPED_x/js']));
  assert.equal(O.providerScripts('lemin', ['https://leminnow.com.evil.example/x.js', 'http://api.leminnow.com/x.js']), false);
  assert.equal(O.providerScripts('lemin', ['https://shop.example/leminnow.com.js']), false);
  assert.equal(C.KIND_INFO.lemin.credits, true);
  assert.ok(C.LISTED.includes('lemin'));
});
