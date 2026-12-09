// The 0.4.0 generic kinds (src/content/generic.ts): what a right-click on each of Browsa's lab pages is taken for
// (captcha-check.browsa.io/lab/<kind>, their markup as the lab server draws it), what is left alone, and how an
// instruction, a transcript and a question are read.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { JSDOM } from 'jsdom';
import { load } from './load.mjs';

const IMG = 'data:image/png;base64,iVBORw0KGgo=';
const lab = (kind, prompt, widget) => `<!doctype html><html><head><style>#h{position:absolute;width:44px;height:44px;cursor:grab}</style></head>
<body data-kind="${kind}"><main><h1>Lab captcha: ${kind}</h1><p id="prompt">${prompt}</p><div id="w">${widget}</div>
<button id="submit" type="button">Submit</button><button id="again" type="button">New challenge</button>
<p id="result" data-state="idle"></p><small>Browsa's own test page for measuring captcha solving.</small></main></body></html>`;
const PAGES = {
  text: lab('text-latin', '', `<img id="im" src="${IMG}"><input id="a" autocomplete="off" aria-label="answer">`),
  click: lab('click', 'Click the red circle, then the blue square', `<img id="im" src="${IMG}"><div id="m"></div><button type="button">Clear</button>`),
  slider: lab('slider', 'Drag the piece into the gap', `<img id="im" src="${IMG}"><img id="pc" src="${IMG}"><div id="t"><div id="h"></div></div>`),
  audio: lab('audio', 'Type the five digits you hear', `<audio controls src="data:audio/wav;base64,UklGRg=="></audio><input id="a" aria-label="answer">`),
  rotate: lab('rotate', 'Turn the picture upright', `<img id="im" src="${IMG}"><button type="button">⟲</button><button type="button">⟳</button>`),
  question: '<!doctype html><form><label for="q">If tomorrow is Saturday, what day is today?</label><input id="q" name="q"><button>Send</button></form>',
  login: '<!doctype html><form><label for="e">Email</label><input id="e" name="email"><input type="password"><button>Sign in</button></form>',
  article: '<!doctype html><article><h1>Our trip</h1><p>We went to the coast and took pictures.</p><img id="photo" src="/a.jpg"></article>',
};

let win;
function use(html) {
  win = new JSDOM(html, { url: 'https://captcha-check.browsa.io/lab/x' }).window;
  for (const k of ['window', 'document', 'location', 'NodeFilter', 'getComputedStyle', 'HTMLElement', 'HTMLImageElement', 'HTMLInputElement',
    'HTMLTextAreaElement', 'HTMLCanvasElement', 'Element']) {
    Object.defineProperty(globalThis, k, { value: win[k], configurable: true, writable: true });
  }
  return win.document;
}
use(PAGES.text);
globalThis.top = globalThis.window;
const G = await load('src/content/generic.ts');

test('a right-click on each lab page is taken for its kind', () => {
  let d = use(PAGES.text);
  assert.equal(G.classify(d.getElementById('im')).kind, 'text');
  assert.equal(G.classify(d.getElementById('a')).kind, 'text');
  d = use(PAGES.click);
  const c = G.classify(d.getElementById('im'));
  assert.equal(c.kind, 'gclick');
  assert.equal(c.instruction, 'Click the red circle, then the blue square');
  d = use(PAGES.slider);
  const s = G.classify(d.getElementById('im'));
  assert.equal(s.kind, 'gslider');
  assert.equal(s.knob.id, 'h');
  assert.equal(s.piece.id, 'pc');
  assert.equal(G.classify(d.getElementById('pc')).kind, 'gslider', 'the piece itself was right-clicked');
  d = use(PAGES.audio);
  assert.equal(G.classify(d.querySelector('audio')).kind, 'gaudio');
  assert.equal(G.classify(d.getElementById('a')).kind, 'gaudio');
  d = use(PAGES.question);
  const q = G.classify(d.getElementById('q'));
  assert.equal(q.kind, 'gquestion');
  assert.equal(q.question, 'If tomorrow is Saturday, what day is today?');
});

test('left alone: the lab rotate page (no task for it), a sign-in field, a photo in an article, nothing', () => {
  let d = use(PAGES.rotate);
  assert.equal(G.classify(d.getElementById('im')), null);
  d = use(PAGES.login);
  assert.equal(G.classify(d.getElementById('e')), null, 'a field name is not a question');
  assert.equal(G.classify(d.querySelector('input[type=password]')), null);
  d = use(PAGES.article);
  assert.equal(G.classify(d.getElementById('photo')), null);
  assert.equal(G.classify(null), null);
});

test('how many things an instruction asks to click', () => {
  assert.equal(G.itemCount('Click the red circle, then the blue square'), 2);
  assert.equal(G.itemCount('Click the green star, then the purple triangle, then the orange square'), 3);
  assert.equal(G.itemCount('Select the bicycle'), 1);
  assert.equal(G.itemCount('Click on A, B, C, D, E, F, G, H'), 6, 'at most 6 (the API takes 1 to 6)');
});

test('a transcript is typed as digits when it is spoken digits, else as heard', () => {
  assert.equal(G.audioAnswer('four seven one nine two'), '47192');
  assert.equal(G.audioAnswer('4 7 1 9 2'), '47192');
  assert.equal(G.audioAnswer('oh five two'), '052');
  assert.equal(G.audioAnswer('blue river stone'), 'blue river stone');
  assert.equal(G.audioAnswer(''), '');
});
