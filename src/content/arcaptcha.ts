// ARCaptcha (arcaptcha.co / .ir): drawn in the page, from the vendor's own scripts. A tick box (#arc-checkbox) opens a
// full-page layer (#arcaptcha_full_body_container) with the wanted thing in #guide, nine pictures (.challenge-image)
// and Confirm (#submit-btn). The pictures fade in for about 3 s: they are read only after their sources held still
// for 1.2 s. The nine go to ArCaptchaTask (which pictures show the thing), those are clicked, then Confirm.
// Solved ONLY on the widget's own accepted state: tick image shown, layer gone, token in the form. A wrong answer
// brings new pictures (the next round); nothing else counts as a pass.
import type { Ctx } from './main';
import { capture, report, solveTask } from '../lib/msg';
import { type Box, boxOf, click, clickBox, idle, sleep, visible } from '../lib/input';
import { providerScripts } from '../lib/origin';

const BUDGET_S = 90;
const MAX_ROUNDS = 4;
const HOLD_S = 1.2;
const TOKEN_MIN = 20;

const q = <T extends Element = HTMLElement>(s: string, root: ParentNode = document) => root.querySelector<T>(s);

export interface ArcState {
  present: boolean; ticked: boolean; open: boolean; token: number;
  target: string; tiles: Box[]; confirm: Box | null; key: string; tick: Box | null;
}

export const root = (doc: Document = document) => q('[id^="arcaptcha-widget"]', doc);

export function state(doc: Document = document): ArcState {
  const r = root(doc);
  const cb = r && q('#arc-checkbox', r);
  const pop = q('#arcaptcha_full_body_container', doc);
  const open = !!pop && visible(pop);
  const imgs = open ? Array.from(pop!.querySelectorAll('.challenge-image')) : [];
  const g = pop && q('#guide', pop);
  const conf = pop && q('#submit-btn', pop);
  const tick = r && q('#checked-in-the-box', r);
  return {
    present: !!cb && visible(cb),
    ticked: !!tick && visible(tick),
    open,
    token: String(q<HTMLInputElement>('input[name="arcaptcha-token"]', r || doc)?.value || '').length,
    target: (g && q('span', g)?.textContent || '').replace(/\s+/g, ' ').trim(),
    tiles: imgs.filter((e) => visible(e)).map(boxOf),
    confirm: conf && visible(conf) ? boxOf(conf) : null,
    key: imgs.map((e) => (q<HTMLImageElement>('img', e)?.src || '').slice(-12)).join('|'),
    tick: cb && visible(cb) ? boxOf(cb) : null,
  };
}

/** The widget's own accepted state: tick image shown, pop-up gone, a long token. A guess never counts. */
export const passed = (s: ArcState = state()) => s.ticked && !s.open && s.token > TOKEN_MIN;

/** A challenge to answer now: the tick box (or the open pictures) of a widget loaded from the vendor, not yet passed. */
export const present = (doc: Document = document) => { const s = state(doc); return (s.present || s.open) && !passed(s); };

const gridReady = (s: ArcState) => s.open && s.tiles.length >= 4 && s.tiles.length === (document.querySelectorAll('#arcaptcha_full_body_container .challenge-image').length) && !!s.confirm && !!s.target;

/** The pictures once they stopped changing (they fade in and their sources change meanwhile). */
async function held(): Promise<ArcState> {
  const end = performance.now() + 9000;
  let s = state(), since = performance.now();
  while (performance.now() < end && performance.now() - since < HOLD_S * 1000) {
    await sleep(0.25);
    const c = state();
    if (!c.open) return c;
    if (c.key !== s.key) since = performance.now();
    s = c;
  }
  return s;
}

async function solve(ctx: Ctx): Promise<{ solved: boolean; reason: string; rounds: number }> {
  const t0 = performance.now();
  let rounds = 0, lastKey = '', tickedAt = 0, reason = 'timeout';
  while ((performance.now() - t0) / 1000 < BUDGET_S) {
    let s = state();
    if (passed(s)) return { solved: true, reason: 'solved', rounds };
    if (!s.present && !s.open) {
      if ((performance.now() - t0) / 1000 > 15) return { solved: false, reason: 'no_captcha', rounds };
      await sleep(0.8); continue;
    }
    if (!gridReady(s)) {
      if (!s.open && s.tick && !s.ticked && performance.now() - tickedAt > 8000) {
        await idle(0.5, 1.2);
        await clickBox(s.tick);
        tickedAt = performance.now();
      }
      await sleep(0.8); continue;
    }
    if (s.key === lastKey) { await sleep(0.6); continue; }
    s = await held();
    if (!gridReady(s)) continue;
    if (rounds >= MAX_ROUNDS) return { solved: false, reason: 'rejected', rounds };
    lastKey = s.key;
    rounds++;
    report('arcaptcha', 'round', { n: rounds });
    const images = await capture(s.tiles);
    if (!images || images.length !== s.tiles.length) return { solved: false, reason: 'no_picture', rounds };
    const r = await solveTask('arcaptcha', { type: 'ArCaptchaTask', question: s.target, images });
    if (r.errorId) return { solved: false, reason: String(r.errorCode || 'api_error').toLowerCase(), rounds };
    const picks: number[] = Array.isArray(r.solution?.objects) ? r.solution.objects : [];
    const now = state();
    if (now.key !== s.key || now.tiles.length !== s.tiles.length) continue;       // the pictures changed under the look
    for (const i of picks) {
      if (Number.isInteger(i) && s.tiles[i]) { await clickBox(boxOf(Array.from(document.querySelectorAll('#arcaptcha_full_body_container .challenge-image'))[i])); await idle(0.25, 0.6); }
    }
    await idle(0.4, 0.9);
    const conf = q('#arcaptcha_full_body_container #submit-btn');
    if (!conf || !visible(conf)) { reason = 'closed'; continue; }
    await click(conf);
    reason = 'rejected';
    // the verdict: the widget accepted (passed), or it shows new pictures (a refusal), within a few seconds
    for (let i = 0; i < 10; i++) {
      await sleep(0.5);
      const v = state();
      if (passed(v)) return { solved: true, reason: 'solved', rounds };
      if (v.open && v.key && v.key !== s.key) break;
    }
  }
  return passed() ? { solved: true, reason: 'solved', rounds } : { solved: false, reason, rounds };
}

export async function runArCaptcha(ctx: Ctx) {
  let busy = false;
  const go = async (why: 'auto' | 'button') => {
    if (busy || !present()) return;
    busy = true;
    const t0 = performance.now();
    const b = state().tick;
    try {
      const may = await ctx.start('arcaptcha', why, { verified: providerScripts('arcaptcha'), anchor: b });
      if (!may.ok) return;
      const r = await solve(ctx);
      ctx.end('arcaptcha', r.solved ? 'solved' : 'failed', { reason: r.reason, rounds: r.rounds, seconds: (performance.now() - t0) / 1000, anchor: b });
    } finally {
      busy = false;
    }
  };
  ctx.onManual('arcaptcha', present, () => go('button'), () => state().tick);
  for (;;) {
    await sleep(0.8);
    if (busy || !ctx.cfg.auto || ctx.skipAuto('arcaptcha')) continue;
    if (present()) await go('auto');
  }
}
