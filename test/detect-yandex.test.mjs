// Yandex SmartCaptcha: only Yandex's own frames start it, the task is read by its markup (text answered; silhouette and
// kaleidoscope known but not answered), a hidden task is not one, and "solved" is only the box's own checked state.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { JSDOM } from 'jsdom';
import { load } from './load.mjs';

const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'https://captcha-api.yandex.ru/advanced.en.0123abcd4567.html' });
for (const k of ['window', 'document', 'location', 'HTMLElement', 'Element', 'getComputedStyle']) {
  Object.defineProperty(globalThis, k, { value: dom.window[k], configurable: true, writable: true });
}
// no layout in jsdom: every element is 100 x 100 unless it carries class "zero"
dom.window.Element.prototype.getBoundingClientRect = function () {
  const z = this.classList.contains('zero');
  return { left: 0, top: 0, x: 0, y: 0, width: z ? 0 : 100, height: z ? 0 : 100, right: 100, bottom: 100, toJSON() {} };
};

const Y = await load('src/content/yandex.ts');
const C = await load('src/lib/config.ts');
const T = await load('src/content/textcap.ts');

const modal = ({ task = 'image', visibleModal = true, hidden = false } = {}) => `<style>*{opacity:1}</style>
<div class="Modal ${visibleModal ? 'Modal_visible' : ''}"><div class="AdvancedCaptcha AdvancedCaptcha_${task} ${hidden ? 'zero' : ''}">
  <div class="AdvancedCaptcha-View"><img alt="Image challenge" src="https://captcha-api.yandex.ru/captchaimage?data=abc"></div>
  <input class="Textinput-Control" name="rep" aria-label="Text from image"><button type="submit">Submit</button></div></div>`;
const checkbox = (cls = '') => `<div class="CheckboxCaptcha ${cls}"><input class="CheckboxCaptcha-Button" type="checkbox" role="checkbox" aria-checked="false"></div>`;

test("only Yandex's own checkbox and task frames are the widget", () => {
  assert.ok(Y.isYandexFrame('https://captcha-api.yandex.ru/checkbox.en.7b6a1c2d3e4f.html?sitekey=x'));
  assert.ok(Y.isYandexFrame('https://smartcaptcha.yandexcloud.net/advanced.ru.0123abcd4567.html'));
  assert.equal(Y.isYandexFrame('https://captcha-api.yandex.ru/demo'), false, 'the demo page itself');
  assert.equal(Y.isYandexFrame('https://captcha-api.yandex.ru.evil.example/checkbox.en.7b6a1c2d3e4f.html'), false);
  assert.equal(Y.isYandexFrame('http://captcha-api.yandex.ru/checkbox.en.7b6a1c2d3e4f.html'), false, 'not https');
  assert.equal(Y.isYandexFrame('https://shop.example/checkbox.en.7b6a1c2d3e4f.html'), false);
});

test('the text task is found with its picture, field and Submit; other tasks are named, not answered', () => {
  document.body.innerHTML = modal();
  assert.equal(Y.taskOf(), 'text');
  assert.equal(Y.taskShown(), true);
  const p = Y.parts();
  assert.ok(p.img && p.input && p.submit);
  document.body.innerHTML = modal({ task: 'silhouette' });
  assert.equal(Y.taskOf(), 'silhouette');
  document.body.innerHTML = modal({ task: 'kaleidoscope' });
  assert.equal(Y.taskOf(), 'kaleidoscope');
});

test('no task on an empty frame, a closed modal or a hidden task', () => {
  document.body.innerHTML = '<div class="Modal"></div>';
  assert.equal(Y.taskShown(), false);
  document.body.innerHTML = modal({ visibleModal: false });
  assert.equal(Y.taskShown(), false);
  document.body.innerHTML = modal({ hidden: true });
  assert.equal(Y.taskShown(), false);
});

test('verdict: solved only on the checkbox frame\'s own checked state', () => {
  document.body.innerHTML = '<div>nothing</div>';
  assert.equal(Y.checkboxState(), 'none');
  document.body.innerHTML = checkbox();
  assert.equal(Y.checkboxState(), 'unchecked');
  document.body.innerHTML = checkbox('CheckboxCaptcha_checked');
  assert.equal(Y.checkboxState(), 'checked');
  document.body.innerHTML = checkbox('CheckboxCaptcha_loading');
  assert.equal(Y.checkboxState(), 'unchecked', 'loading is not a pass');
});

test('the task picture is not taken for a generic picture-text captcha', () => {
  document.body.innerHTML = modal();
  assert.equal(T.captchaParts(), null);
});

test('registered, credits kind', () => {
  assert.ok(C.KINDS.includes('yandex'));
  assert.equal(C.KIND_INFO.yandex.credits, true);
});
