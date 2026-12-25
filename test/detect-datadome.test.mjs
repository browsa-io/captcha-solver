// DataDome slider: the frame's state decides everything. The slider (knob and end target) is slid; the block view
// (DataDome refusing the address) and the picture puzzle are never slid, and a refusal is never a pass.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { JSDOM } from 'jsdom';
import { load } from './load.mjs';

const boot = new JSDOM('<!doctype html><html><body></body></html>', { url: 'https://geo.captcha-delivery.com/captcha/' });
for (const k of ['window', 'document', 'location', 'HTMLElement', 'Element', 'getComputedStyle']) {
  Object.defineProperty(globalThis, k, { value: boot.window[k], configurable: true, writable: true });
}
const DD = await load('src/content/datadome.ts');
const C = await load('src/lib/config.ts');
const R = await load('src/lib/reasons.ts');
const shown = (el) => !!el && el.style.display !== 'none';       // jsdom has no layout
const FE = 'https://geo.captcha-delivery.com/captcha/?initialCid=x&hash=h&cid=c&t=fe&s=1';
// DataDome titles even its slider frame "You have been blocked" (seen live, 24 Dec 2026)
const doc = (body) => new JSDOM(`<!doctype html><html><head><title>You have been blocked</title></head><body>${body}</body></html>`).window.document;
const SLIDER = '<div id="captcha__frame" class="simple"><p>Slide right to complete the puzzle</p><div class="sliderContainer">'
  + '<div class="sliderTarget"></div><div class="slider"><span class="sliderIcon"></span></div></div></div>';

test('DataDome: the simple slider is found with its knob and end target', () => {
  const s = DD.ddState(doc(SLIDER), FE, shown);
  assert.equal(s.mode, 'slider');
  assert.ok(s.knob.classList.contains('slider') && s.target.classList.contains('sliderTarget'));
});

test('DataDome: the block view is refused, never slid (by its address or its words with no knob)', () => {
  assert.equal(DD.ddState(doc(SLIDER), 'https://geo.captcha-delivery.com/captcha/?initialCid=x&t=bv', shown).mode, 'block');
  assert.equal(DD.ddState(doc('<h1>You have been blocked</h1><p>You have been blocked. Please try again later.</p>'), FE, shown).mode, 'block');
  assert.equal(DD.ddState(doc('<h1>You have been blocked</h1>' + SLIDER.replace('class="slider"', 'class="slider" style="display:none"')), FE, shown).mode, 'block');
});

test('DataDome: a knob with no end target is the picture puzzle (unsupported); an empty frame is nothing', () => {
  assert.equal(DD.ddState(doc(SLIDER.replace('<div class="sliderTarget"></div>', '')), FE, shown).mode, 'puzzle');
  assert.equal(DD.ddState(doc('<p>Loading</p>'), FE, shown), null);
  assert.equal(DD.ddState(doc(SLIDER.replace('class="slider"', 'class="slider" style="display:none"')), FE, shown), null, 'a hidden knob is not a slider');
});

test('DataDome: frames by address only; free, needs Trusted input; a refused address has its own line', () => {
  assert.ok(DD.isDataDomeFrame(FE));
  assert.equal(DD.isDataDomeFrame('https://geo.captcha-delivery.com/interstitial/?initialCid=x'), false);
  assert.equal(DD.isDataDomeFrame('https://captcha-delivery.com.evil.example/captcha/'), false);
  assert.equal(C.KIND_INFO.datadome.credits, false);
  assert.equal(C.KIND_INFO.datadome.trusted, true);
  assert.equal(C.gate({ ...C.DEFAULTS, apiKey: 'k', types: { ...C.DEFAULTS.types, datadome: true }, trustedInput: false }, 'datadome', 'shop.example'), 'needs_trusted');
  assert.equal(R.verdictFor('address_refused'), 'failed');
  assert.equal(R.retryable('address_refused'), false, 'a refused address is not tried again by itself');
  assert.match(R.explain('address_refused', 'datadome').text, /DataDome refused/);
});
