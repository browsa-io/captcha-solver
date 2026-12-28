// Arkose: only its own game frame runs the kind, the two games are told apart, "solved" is only the game's own
// "Verification complete" screen; on for a new install in Chrome (measured 25 Dec 2026), off in Firefox.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { JSDOM } from 'jsdom';
import { load } from './load.mjs';

const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'https://client-api.arkoselabs.com/fc/assets/ec-game-core/game-core/1.42.0/standard/index.html' });
for (const k of ['window', 'document', 'location', 'HTMLElement', 'Element', 'getComputedStyle']) {
  Object.defineProperty(globalThis, k, { value: dom.window[k], configurable: true, writable: true });
}
dom.window.Element.prototype.getBoundingClientRect = function () {
  const z = this.classList.contains('zero');
  return { left: 0, top: 0, x: 0, y: 0, width: z ? 0 : 100, height: z ? 0 : 100, right: 100, bottom: 100, toJSON() {} };
};

const A = await load('src/content/arkose.ts');
const C = await load('src/lib/config.ts');

const arrows = `<h2>Match the number of rocks with the number on the left (1 of 2)</h2>
  <img class="key-frame-image"><div class="answer-frame"><img aria-label="Image 1 of 6." style="background-image:url(&quot;blob:https://client-api.arkoselabs.com/abc-123&quot;)"></div>
  <a class="left-arrow"></a><a class="right-arrow"></a><div class="pip-container" aria-label="1 of 6"></div><button>Submit</button>
  <button class="reload-button zero">Reload Challenge</button><button class="restart-button">Restart</button>`;
const tile = `<h2>Pick the image that is the correct way up</h2>${[1, 2, 3, 4, 5, 6].map((i) => `<button class="tile" aria-label="Image ${i} of 6."></button>`).join('')}`;
const set = (h) => { document.body.innerHTML = '<style>*{opacity:1}</style>' + h; return A.state(); };

test('only the game frame on Arkose hosts', () => {
  assert.equal(A.isArkoseFrame('https://client-api.arkoselabs.com/fc/assets/ec-game-core/game-core/1.42.0/standard/index.html?session=x'), true);
  assert.equal(A.isArkoseFrame('https://acme-api.arkoselabs.com/fc/assets/ec-game-core/game-core/1.42.0/standard/index.html'), true);
  assert.equal(A.isArkoseFrame('https://client-api.arkoselabs.com/v2/4.10.1/enforcement.abc.html'), false, 'the outer frame holds no game');
  assert.equal(A.isArkoseFrame('https://arkoselabs.com.evil.example/game-core/'), false);
  assert.equal(A.isArkoseFrame('http://client-api.arkoselabs.com/fc/assets/ec-game-core/game-core/'), false);
});

test('home, arrows and tile read apart; the wave is cut from the words', () => {
  let s = set('<h2>Protecting your account</h2><button>Start Puzzle</button>');
  assert.ok(s.start);
  assert.equal(A.game(s), '');
  assert.equal(A.present(), true);
  s = set(arrows);
  assert.equal(A.game(s), 'arrows');
  assert.deepEqual(s.pip, [1, 6]);
  assert.equal(s.sprite.endsWith('abc-123'), true);
  assert.ok(s.restart);
  assert.equal(A.instruction(s.prompt), 'Match the number of rocks with the number on the left');
  s = set(tile);
  assert.equal(A.game(s), 'tile');
  assert.equal(s.tiles.length, 6);
  assert.deepEqual(A.core([0, 0, 36, 36]), [9, 9, 18, 18]);
});

test('verdict: solved only on the game\'s own completion; Try again is a refusal', () => {
  let s = set('<h2>Verification complete!</h2><p>You\'ve proven you\'re a human. Continue your action.</p>');
  assert.equal(s.done, true);
  assert.equal(A.present(), false);
  s = set('<h2>That was not quite right.</h2><button>Try again</button>');
  assert.equal(s.done, false);
  assert.ok(s.again);
  assert.equal(A.present(), true);
  set('<p>Working, please wait...</p>');
  assert.equal(A.present(), false);
});

test('on for a new install in Chrome once measured (16 of 16 per game); in Firefox since 28 Dec (15 of 16)', async () => {
  const F = await load('src/lib/config.ts', { target: 'firefox' });
  assert.equal(C.DEFAULTS.types.arkose, true);
  assert.equal(F.DEFAULTS.types.arkose, true);
  assert.equal(C.KIND_INFO.arkose.credits, true);
});
