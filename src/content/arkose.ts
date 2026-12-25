// Arkose (FunCaptcha), in its game frame (…arkoselabs.com/…/game-core/…, nested in the enforcement frame; the
// background checks the asking frame's address). Off by default (its own switch), not listed until measured.
//   home      "Start Puzzle" is pressed.
//   arrows    one answer picture at a time (pip "k of 6") beside a key card: each position is captured (right arrow
//             between), the pictures and the card go to FunCaptchaClassification, the left arrow walks back to the
//             chosen one, then Submit. The pip is read after every press: a press that missed is pressed again.
//   tile      six pictures as buttons: captured, sent, the chosen one clicked (that submits).
// Solved ONLY on the game's own "Verification complete" screen. "Try again" is a refused round; an answer the
// service is not sure of gets Restart (a new challenge), never a guess.
import type { Ctx } from './main';
import { capture, report, solveTask } from '../lib/msg';
import { type Box, boxOf, click, clickBox, idle, sleep, visible } from '../lib/input';
import { PROVIDER_FRAMES } from '../lib/origin';

export const isArkoseFrame = (u: string) => PROVIDER_FRAMES.arkose!(u) && /\/game-core\//.test(u);

const BUDGET_S = 150;
const MAX_ROUNDS = 8;
const STEP_S = 0.45;
const MAX_TILES = 8;

const q = <T extends Element = HTMLElement>(s: string, root: ParentNode = document) => root.querySelector<T>(s);
const qa = (s: string) => Array.from(document.querySelectorAll<HTMLElement>(s));
const shown = (e: Element | null | undefined): e is HTMLElement => !!e && visible(e as HTMLElement);
const button = (re: RegExp) => qa('button').find((b) => re.test((b.textContent || '').trim()) && shown(b)) || null;

export interface ArkState {
  prompt: string; start: HTMLElement | null; again: HTMLElement | null; submit: HTMLElement | null;
  restart: HTMLElement | null; right: HTMLElement | null; left: HTMLElement | null; pip: [number, number];
  key: HTMLElement | null; answer: HTMLElement | null; tiles: HTMLElement[]; sprite: string; done: boolean;
}

const sprite = (e: HTMLElement | null) => (/url\("?([^")]+)/.exec(e?.style.backgroundImage || '')?.[1] || '').slice(-40);

/** The game frame as shown. */
export function state(doc: Document = document): ArkState {
  const ans = q('.answer-frame img, .answer-frame [aria-label^="Image "]', doc);
  const tiles = Array.from(doc.querySelectorAll<HTMLElement>('button.tile, button[aria-label^="Image "]')).filter(shown);
  const m = /^\s*(\d+)\s+of\s+(\d+)/.exec(q('.pip-container', doc)?.getAttribute('aria-label') || '');
  const vis = (s: string) => { const e = q(s, doc); return shown(e) ? e : null; };
  return {
    prompt: (q('h2', doc)?.textContent || '').replace(/\s+/g, ' ').trim(),
    start: button(/^(start puzzle|begin puzzle|begin|start|verify)$/i),
    again: button(/^try again$/i),
    submit: button(/^submit$/i),
    restart: vis('button.restart-button, button[aria-label="Restart"]'),
    right: vis('a.right-arrow, [aria-label="Navigate to next image"]'),
    left: vis('a.left-arrow, [aria-label="Navigate to previous image"]'),
    pip: m ? [Number(m[1]), Number(m[2])] : [0, 0],
    key: vis('.key-frame-image'),
    answer: shown(ans) ? ans : null,
    tiles,
    sprite: sprite(ans || tiles[0] || null),
    done: /verification complete|you(?:'|’)ve proven you(?:'|’)re a human/i.test(doc.body?.innerText ?? doc.body?.textContent ?? ''),   // shown text only, as the runner reads it
  };
}

export const game = (s: ArkState): 'arrows' | 'tile' | '' =>
  s.answer && s.right && s.left && s.submit ? 'arrows' : s.tiles.length >= 2 ? 'tile' : '';

/** The puzzle's words without its wave "(1 of 5)". */
export const instruction = (prompt: string) => prompt.replace(/\(\s*\d+\s+of\s+\d+\s*\)/gi, '').replace(/\s+/g, ' ').trim();

/** A challenge to answer now: Start, a puzzle or a refused round showing, not the game's own done screen. */
export const present = (doc: Document = document) => {
  const s = state(doc);
  return !s.done && (!!s.start || !!s.again || !!game(s));
};

const box = (e: HTMLElement): Box => boxOf(e);

/** The middle half of a box: the arrows are 36 px circles, and a corner of their box is the picture under them. */
export const core = (b: Box): Box => [b[0] + b[2] / 4, b[1] + b[3] / 4, b[2] / 2, b[3] / 2];

/** Arrows: press left or right until the pip shows `want` (1-based), checking it after each press (a press can
 * miss); false when it will not get there. */
async function goTo(want: number): Promise<boolean> {
  for (let tries = 0; tries < 2 * MAX_TILES + 4; tries++) {
    const s = state();
    const at = s.pip[0];
    if (at === want) return true;
    const arrow = at > want ? s.left : s.right;
    if (!at || !arrow) return false;
    await clickBox(core(box(arrow)));
    for (let w = 0; w < 8 && state().pip[0] === at; w++) await sleep(0.2);
  }
  return false;
}

/** Arrows: each position's picture and the key card; null when the arrows misbehave. */
async function pageThrough(s: ArkState): Promise<{ images: string[]; reference: string; n: number } | null> {
  const n = s.pip[1];
  if (n < 2 || n > MAX_TILES || !(await goTo(1))) return null;
  await sleep(STEP_S);
  const c = state();
  const first = c.answer && await capture([box(c.key || c.answer), box(c.answer)]);
  if (!first || first.length !== 2) return null;
  const images = [first[1]];
  for (let i = 2; i <= n; i++) {
    if (!(await goTo(i))) return null;
    await sleep(STEP_S);                             // the next picture slides in
    const a = state().answer;
    const one = a && await capture([box(a)]);
    if (!one || one.length !== 1) return null;
    images.push(one[0]);
  }
  return { images, reference: first[0], n };
}

/** The state once the game shows its verdict (done, Try again) or a new picture, or after 6 s. */
async function settle(last: string): Promise<ArkState> {
  let s = state();
  for (let i = 0; i < 12; i++) {
    await sleep(0.5);
    s = state();
    if (s.done || s.again || (s.sprite && s.sprite !== last)) break;
  }
  return s;
}

async function solve(): Promise<{ solved: boolean; reason: string; rounds: number }> {
  const t0 = performance.now();
  let rounds = 0, last = '', startedAt = 0, reason = 'timeout';
  const out = (solved: boolean, why: string) => ({ solved, reason: why, rounds });
  while ((performance.now() - t0) / 1000 < BUDGET_S) {
    const s = state();
    if (s.done) return out(true, 'solved');
    if (s.again) {                                   // the last answer was refused: a new challenge after the button
      if (rounds >= MAX_ROUNDS) return out(false, 'rejected');
      await idle(0.6, 1.4);
      await click(s.again);
      await sleep(1.5);
      continue;
    }
    const g = game(s);
    if (!g) {
      if (s.start && performance.now() - startedAt > 6000) {
        await idle(0.5, 1.2);
        await click(s.start);
        startedAt = performance.now();
      }
      await sleep(0.8);
      continue;
    }
    if (s.sprite && s.sprite === last) { await sleep(0.6); continue; }
    if (rounds >= MAX_ROUNDS) return out(false, 'rejected');
    rounds++;
    last = s.sprite || String(rounds);
    report('arkose', 'round', { n: rounds, game: g });
    await sleep(1.0);                                // the pictures draw in after the frame shows them
    const question = instruction(state().prompt);
    let task: Record<string, unknown>;
    let n: number;
    if (g === 'tile') {
      const tiles = state().tiles;
      const images = await capture(tiles.map(box));
      if (!images || images.length !== tiles.length) return out(false, 'no_picture');
      task = { type: 'FunCaptchaClassification', question, images };
      n = tiles.length;
    } else {
      const p = await pageThrough(state());
      if (!p) return out(false, 'error');
      task = { type: 'FunCaptchaClassification', question, images: p.images, reference: p.reference };
      n = p.n;
    }
    const r = await solveTask('arkose', task);
    const idx = Array.isArray(r.solution?.objects) ? r.solution.objects[0] : undefined;
    if (r.errorId || !Number.isInteger(idx) || idx < 0 || idx >= n) {
      const code = String(r.errorCode || 'api_error').toLowerCase();
      if (code !== 'error_captcha_unsolvable') return out(false, code);
      reason = 'unsure';                             // not sure: a fresh challenge (Restart), never a guess
      const rs = state().restart;
      if (!rs || rounds >= MAX_ROUNDS) return out(false, reason);
      await click(rs);
      await sleep(1.5);
      continue;
    }
    if (g === 'tile') {
      const t = state().tiles[idx];
      if (!t) return out(false, 'error');
      await idle(0.3, 0.8);
      await click(t);
    } else {
      if (!(await goTo(idx + 1))) return out(false, 'error');
      const c = state();
      if (!c.submit) return out(false, 'error');
      await idle(0.3, 0.8);
      await click(c.submit);
    }
    const after = await settle(last);
    if (after.done) return out(true, 'solved');
    reason = 'rejected';
  }
  return state().done ? out(true, 'solved') : out(false, reason);
}

export async function runArkose(ctx: Ctx) {
  let busy = false;
  const anchor = () => { const s = state(); const e = s.start || s.submit || s.tiles[0] || s.again; return e ? box(e) : null; };
  const go = async (why: 'auto' | 'button') => {
    if (busy || !present()) return;
    busy = true;
    const t0 = performance.now();
    const b = anchor();
    try {
      const may = await ctx.start('arkose', why, { verified: true, anchor: b });
      if (!may.ok) return;
      const r = await solve();
      ctx.end('arkose', r.solved ? 'solved' : 'failed', { reason: r.reason, rounds: r.rounds, seconds: (performance.now() - t0) / 1000, anchor: b });
    } finally {
      busy = false;
    }
  };
  ctx.onManual('arkose', present, () => go('button'), anchor);
  for (;;) {
    await sleep(0.8);
    if (busy || !ctx.cfg.auto || ctx.skipAuto('arkose')) continue;
    if (present()) await go('auto');
  }
}
