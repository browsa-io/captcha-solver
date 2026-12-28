// Six kinds added 28 Dec 2026, all built and off until measured: Private Captcha, TrustCaptcha, captcha.eu, Shumei
// slide-to-the-end, Dingxiang slide, IconCaptcha (waiting on the API's IconCaptchaTask; here against mocked replies).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { JSDOM } from 'jsdom';
import { load } from './load.mjs';

const boot = new JSDOM('<!doctype html><html><body></body></html>', { url: 'https://shop.example/' });
for (const k of ['window', 'document', 'location', 'HTMLElement', 'Element', 'getComputedStyle', 'HTMLCanvasElement', 'HTMLIFrameElement']) {
  Object.defineProperty(globalThis, k, { value: boot.window[k], configurable: true, writable: true });
}
const seen = () => { globalThis.getComputedStyle = () => ({ visibility: 'visible', display: 'block', opacity: '1' }); };
const W = await load('src/content/clickwidgets.ts');
const S = await load('src/content/shumei.ts');
const D = await load('src/content/dingxiang.ts');
const I = await load('src/content/iconcaptcha.ts');
const C = await load('src/lib/config.ts');
const F = await load('src/lib/config.ts', { target: 'firefox' });
const doc = (h) => new JSDOM(`<body>${h}</body>`, { url: 'https://shop.example/' }).window.document;
const NEW = ['privatecaptcha', 'trustcaptcha', 'captchaeu', 'smauto', 'dxslide', 'iconcaptcha'];

test('Private Captcha: found by its element; accepted only when verified AND the solution field is filled', () => {
  const d = doc('<form><private-captcha data-state="ready"></private-captcha><input name="private-captcha-solution" value=""></form>');
  const host = d.querySelector('private-captcha');
  host.attachShadow({ mode: 'open' }).innerHTML = '<label><input type="checkbox" id="pc-checkbox"></label>';
  let w = W.privateCaptcha(d)[0];
  assert.equal(w.state, 'ready');
  assert.ok(w.box && w.box.tagName === 'INPUT' || w.box.tagName === 'LABEL', 'a thing to click, from the shadow root');
  assert.equal(W.accepted(w), false);
  host.setAttribute('data-state', 'verified');
  assert.equal(W.accepted(W.privateCaptcha(d)[0]), false, 'verified without the field is not a pass');
  d.querySelector('input[name=private-captcha-solution]').value = 'tok';
  assert.equal(W.accepted(W.privateCaptcha(d)[0]), true);
  assert.deepEqual(W.privateCaptcha(doc('<div data-state="verified"></div>')), []);
});

test('TrustCaptcha: the checkbox control in the shadow root, its aria state and token field', () => {
  const d = doc('<form><trustcaptcha-component></trustcaptcha-component><input name="tc-verification-token" value=""></form>');
  const host = d.querySelector('trustcaptcha-component');
  const sr = host.attachShadow({ mode: 'open' });
  sr.innerHTML = '<div class="tc-checkbox-control" role="checkbox" aria-checked="false" aria-busy="false"></div>';
  assert.equal(W.trustCaptcha(d)[0].state, 'unchecked');
  sr.querySelector('.tc-checkbox-control').setAttribute('aria-busy', 'true');
  assert.equal(W.trustCaptcha(d)[0].state, 'verifying');
  sr.querySelector('.tc-checkbox-control').setAttribute('aria-checked', 'true');
  assert.equal(W.accepted(W.trustCaptcha(d)[0]), false, 'checked without a token');
  d.querySelector('input').value = 'tok';
  assert.equal(W.accepted(W.trustCaptcha(d)[0]), true);
  assert.deepEqual(W.trustCaptcha(doc('<trustcaptcha-component></trustcaptcha-component>')), [], 'no control, no widget');
});

test('captcha.eu: the button inside its same-origin frame, field in the page', () => {
  const d = doc('<iframe id="cpt_frame"></iframe><input type="hidden" id="captcha_at_solution" value="">');
  const fd = d.querySelector('iframe').contentDocument;
  fd.body.innerHTML = '<button id="waca-button" role="checkbox" aria-checked="false"></button>';
  assert.equal(W.captchaEu(d)[0].state, 'unchecked');
  fd.querySelector('#waca-button').setAttribute('aria-checked', 'true');
  assert.equal(W.accepted(W.captchaEu(d)[0]), false);
  d.querySelector('#captcha_at_solution').value = 'tok';
  assert.equal(W.accepted(W.captchaEu(d)[0]), true);
  assert.deepEqual(W.captchaEu(doc('<iframe></iframe>')), []);
  // the button's own box is in the frame's coordinates: the click point is moved by the frame's place
  const w = W.captchaEu(d)[0];
  w.el.getBoundingClientRect = () => ({ left: 100, top: 200, width: 300, height: 80 });
  w.box.getBoundingClientRect = () => ({ left: 5, top: 6, width: 28, height: 28 });
  assert.deepEqual(W.pageBox(w), [105, 206, 28, 28]);
});

test('Shumei: auto_slide mode is told from slide and select', () => {
  const d = doc('<div class="shumei_captcha_wrapper mode-auto_slide"></div><div class="shumei_captcha_wrapper mode-slide"></div>');
  const [a, s] = S.roots(d);
  assert.equal(S.isAuto(a), true);
  assert.equal(S.isAuto(s), false);
  assert.equal(S.isSlide(a), false);
});

test('Dingxiang slide: its own wrapper and states, apart from rotate', () => {
  seen();
  const d = doc(`<div class="dx_captcha_basic_wrapper"><div class="dx_captcha_basic_main-box" style="display:block"></div>
    <div class="dx_captcha_basic_sub-slider"><img src="https://static4.dingxiang-inc.com/picture/dx/x/abc123.webp"></div>
    <div class="dx_captcha_basic_bar-success" style="display:none"></div></div>`);
  for (const e of d.querySelectorAll('.dx_captcha_basic_main-box, .dx_captcha_basic_bar-success')) e.getBoundingClientRect = () => ({ left: 0, top: 0, width: 300, height: 40 });
  const w = D.active(d, 'dxslide');
  assert.ok(w);
  assert.equal(D.active(d), null, 'not a rotate puzzle');
  assert.equal(D.barState(w, 'dxslide'), '');
  assert.equal(D.challengeKey(w, 'dxslide'), 'abc123.webp');
  w.querySelector('.dx_captcha_basic_bar-success').style.display = 'block';
  assert.equal(D.barState(w, 'dxslide'), 'success');
});

test('IconCaptcha: slot layout of the generator, states, answer points', () => {
  assert.equal(I.slotX(5, 0), 17);                    // size 50, off 17, add 14
  assert.equal(I.slotX(8, 7), 20 * 7 + 5 + 20 * 7);   // size 20, off 5, add 20
  assert.ok(Number.isNaN(I.slotX(4, 0)));
  const box = [100, 40, 320, 50];
  const [x, y] = I.slotPoint(box, 2, 5, () => 0.5);
  assert.ok(x > 100 + I.slotX(5, 2) && x < 100 + I.slotX(5, 2) + 30, 'inside slot 2');
  assert.ok(y > 40 && y < 90);
  assert.equal(I.slotPoint(box, 5, 5), null);
  assert.equal(I.slotPoint(box, -1, 5), null);
  assert.equal(I.slotPoint(box, 1.5, 5), null);
  assert.equal(I.slotPoint(box, 0, 4), null);
  const w = doc('<div class="iconcaptcha-widget iconcaptcha-init"></div>').querySelector('div');
  assert.equal(I.state(w), 'start');
  w.className = 'iconcaptcha-widget iconcaptcha-success';
  assert.equal(I.passed(w), true);
  w.className = 'iconcaptcha-widget iconcaptcha-error';
  assert.equal(I.state(w), 'error');
});

test('IconCaptcha against mocked API replies: {slot, count} is clicked, errors are reasons, nothing is guessed', () => {
  const box = [0, 0, 320, 50];
  const ok = I.pointFor({ errorId: 0, solution: { slot: 3, count: 6 } }, box, () => 0.5);
  assert.ok(ok.pt && ok.pt[0] > I.slotX(6, 3) && ok.pt[0] < I.slotX(6, 3) + 30);
  assert.deepEqual(I.pointFor({ errorId: 1, errorCode: 'ERROR_CAPTCHA_UNSOLVABLE' }, box), { why: 'unread' });
  assert.deepEqual(I.pointFor({ errorId: 1, errorCode: 'ERROR_TASK_TYPE_NOT_SUPPORTED' }, box), { why: 'error_task_type_not_supported' });
  assert.deepEqual(I.pointFor({ errorId: 0, solution: { slot: 9, count: 5 } }, box), { why: 'bad_answer' });
  assert.deepEqual(I.pointFor({ errorId: 0, solution: {} }, box), { why: 'bad_answer' });
  // the demo: a 300 px bitmap stretched over 318 CSS px, its click layer 326 px from 4 px further left
  const cv = [100, 40, 318, 50], sel = [96, 42, 326, 50];
  for (const [slot, n] of [[0, 5], [4, 5], [3, 8], [7, 8], [6, 7]]) {
    for (const r of [() => 0, () => 0.999]) {
      const p = I.pointFor({ errorId: 0, solution: { slot, count: n } }, cv, r, 300, sel).pt;
      const xs = (p[0] - cv[0]) * 300 / 318;                       // strip px under the point
      assert.ok(xs > I.slotX(n, slot) && xs < I.slotX(n, slot) + 30, `on icon ${slot}/${n}`);
      assert.equal(Math.ceil(Math.round(p[0] - sel[0]) / (326 / n)) - 1, slot, `server slot ${slot}/${n}`);
    }
  }
  // the last of 8 icons drawn from 285 px: cut off by a 288 px bitmap
  assert.deepEqual(I.pointFor({ errorId: 0, solution: { slot: 7, count: 8 } }, [0, 0, 288, 50], () => 0.5, 288), { why: 'cut_off' });
});

test('the six kinds are registered; five are on in Chrome only, IconCaptcha is on in both, credits are told true', () => {
  const five = NEW.filter((k) => k !== 'iconcaptcha');
  for (const k of NEW) {
    assert.ok(C.KINDS.includes(k), k);
    const inFf = ['privatecaptcha', 'trustcaptcha', 'captchaeu', 'smauto', 'iconcaptcha', 'dxslide'].includes(k);   // measured in Firefox 28 Dec 2026
    assert.equal(F.listed(k), inFf, 'firefox ' + k);
    assert.equal(F.DEFAULTS.types[k], inFf, 'firefox ' + k);
  }
  for (const k of five) { assert.equal(C.listed(k), true, 'chrome ' + k); assert.equal(C.DEFAULTS.types[k], true, k); }
  assert.equal(C.listed('iconcaptcha'), true);
  assert.equal(C.DEFAULTS.types.iconcaptcha, true);
  for (const k of ['privatecaptcha', 'trustcaptcha', 'captchaeu', 'smauto']) assert.equal(C.KIND_INFO[k].credits, false, k);
  for (const k of ['dxslide', 'iconcaptcha']) assert.equal(C.KIND_INFO[k].credits, true, k);
  // IconCaptcha is on once a key is set; switched off it reads as type_off
  assert.equal(C.gate(C.merge(C.DEFAULTS, { apiKey: 'agt_live_x' }), 'iconcaptcha', 'a.com'), '');
  assert.equal(C.gate(C.merge(C.DEFAULTS, { apiKey: 'agt_live_x', types: { iconcaptcha: false } }), 'iconcaptcha', 'a.com'), 'type_off');
});
