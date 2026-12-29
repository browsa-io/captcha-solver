// HUMAN's "Press & Hold" (store block pages and dialogs, "Robot or human?"), as Browsa's cloud browsers do it: the
// button sits in a frame inside a closed shadow root under #px-captcha, next to hidden decoys. It is pressed and
// held like a hand until its label says "completed", then released a moment later. The check refuses synthetic
// page events, so this needs Trusted input (the browser's debugger sends real pointer events); without it the
// notice says so. No API call and no credits; the vendor's server gives the verdict (the check goes away).
import type { Ctx } from './main';
import { holdAt, idle, sleep, visible } from '../lib/input';
import { deepAll, shadowOf } from '../lib/dom';
import { providerScripts } from '../lib/origin';
import { report } from '../lib/msg';
import { IS_FIREFOX } from '../lib/config';

const MAX_HOLD_S = 13;                       // upper limit of one hold: the bar fills in 1.5 to 12 s
const SETTLE_S = 2.5;                        // the button at rest this long before the press (press_hold.py settle_s)
const HOLDS = 2;                             // the first hold and one retry
const DONE = /completed/i;

const container = () => document.getElementById('px-captcha');

interface Button { el: HTMLElement; box: [number, number, number, number] }

/** The visible hold button (through the shadow root and the frames), in top-page CSS px: as press_hold.py, the
 * largest visible role=button of at least 60 x 20 px. Smaller ones are not it: the "Accessible challenge" icon
 * beside the button (40 x 40, 24 Dec: held instead of the button when it was taken first), hidden decoys. */
export function holdButton(): Button | null {
  const c = container();
  if (!c) return null;
  const found: Button[] = [];
  const add = (el: HTMLElement, x: number, y: number, w: number, h: number) => {
    if (w >= 60 && h >= 20 && !/accessib/i.test(el.getAttribute('aria-label') || '')) found.push({ el, box: [x, y, w, h] });
  };
  // through shadow roots and frames, frames inside frames too (press_hold.py walks every frame document)
  const walk = (root: ParentNode, ox: number, oy: number, depth: number) => {
    for (const b of deepAll<HTMLElement>('[role="button"]', root)) {
      const r = b.getBoundingClientRect();
      if (depth ? r.width > 0 : visible(b)) add(b, ox + r.left, oy + r.top, r.width, r.height);
    }
    for (const f of deepAll<HTMLIFrameElement>('iframe', root)) {
      const fr = f.getBoundingClientRect();
      if (depth ? fr.width < 2 : !visible(f)) continue;                     // the decoys are hidden
      let doc: Document | null = null;
      try { doc = f.contentDocument; } catch { doc = null; }
      if (doc && depth < 3) walk(doc, ox + fr.left, oy + fr.top, depth + 1);
      else add(f, ox + fr.left, oy + fr.top, fr.width, fr.height);        // a frame we cannot read: it is the button
    }
  };
  walk(c, 0, 0, 0);
  const sr = shadowOf(c);                  // deepAll looks under c, not at c: its own (closed) shadow root holds the check
  if (sr) walk(sr, 0, 0, 0);
  return found.sort((a, b) => b.box[2] * b.box[3] - a.box[2] * a.box[3])[0] || null;
}

const present = () => { const c = container(); return !!c && visible(c) && !!holdButton(); };

// No #px-captcha is not a pass by itself (press_hold.py, 24 Nov): when HUMAN's script fails to load it draws "check
// your internet connection" with no check, and an address the site refuses gets a bare "Forbidden" page.
const SCRIPT_FAILED = /check your internet connection or disable your ad-?blocker/i;
const REFUSED = /^\s*(forbidden|access denied)\b/i;
/** Why the page is still not through ('' = the page behind loaded): the check, its fallback, or a refusal. */
export function stillBlocked(): '' | 'new_puzzle' | 'hold_failed' | 'refused_by_site' {
  if (document.getElementById('px-captcha')) return 'new_puzzle';
  const text = document.body?.innerText || '';
  if (SCRIPT_FAILED.test(text)) return 'hold_failed';
  return text.length < 300 && REFUSED.test(text) ? 'refused_by_site' : '';
}

/** What follows a hold, from what the page shows once the vendor's server answered: through, one fresh hold more
 * (the check is back: HUMAN refused the hold), or the end (a second refusal, its fallback, a refusal by the site). */
export function afterHold(holds: number, still: ReturnType<typeof stillBlocked>): 'solved' | 'retry' | 'failed' {
  if (!still) return 'solved';
  return still === 'new_puzzle' && holds < HOLDS ? 'retry' : 'failed';
}

/** Let go of a hold `s` seconds in: the check went away, the bar is full (label "completed") once `target` seconds
 * have passed, or the upper limit. Every hold has target 0 (let go when full), as press_hold.py. */
export function letGo(s: number, done: boolean, gone: boolean, target: number): boolean {
  return gone || s >= MAX_HOLD_S || (done && s >= target);
}

const label = (b: Button | null) => (b ? b.el.getAttribute('aria-label') || '' : '');

export async function runPressHold(ctx: Ctx) {
  if (!ctx.isTop) return;
  let busy = false;
  let tries = 0;
  const go = async (why: 'auto' | 'button') => {
    if (busy) return;
    const first = holdButton();
    if (!first) return;
    busy = true;
    tries++;
    const t0 = performance.now();
    const held: number[] = [];
    const end = (verdict: 'solved' | 'failed', reason?: string, anchor?: Button['box']) =>
      ctx.end('presshold', verdict, { reason, rounds: held.length, retried: held.length > 1, seconds: (performance.now() - t0) / 1000, anchor });
    try {
      const may = await ctx.start('presshold', why, { verified: providerScripts('presshold'), anchor: first.box });
      if (!may.ok) return;
      if (IS_FIREFOX) { ctx.end('presshold', 'unsupported', { reason: 'no_trusted', anchor: first.box }); return; }
      for (;;) {
        // a fresh button: after a refusal HUMAN keeps the old one, still labelled "completed", for a moment; a hold
        // on that one is let go at once (the runner waits the same way)
        let btn: Button | null = null;
        for (let i = 0; i < 20 && !btn; i++) {
          const b = holdButton();
          if (b && !DONE.test(label(b))) btn = b;
          else await sleep(0.5);
        }
        if (!btn) { end('failed', 'hold_failed', first.box); return; }
        await sleep(SETTLE_S + Math.random() * 0.4);
        btn = holdButton() || btn;                       // it may have moved while the hand came
        const [x, y, w, h] = btn.box;
        const px = Math.round(x + w * (0.4 + Math.random() * 0.2)), py = Math.round(y + h * (0.4 + Math.random() * 0.2));
        report('presshold', 'round', { n: held.length + 1 });   // a pass shows its holds (the next page ends it)
        const hold = await holdAt(px, py);
        if (!hold.ok) { ctx.end('presshold', 'skipped', { reason: 'needs_trusted', anchor: btn.box }); return; }
        const pressed = performance.now();
        try {
          for (;;) {
            // press_hold.py's pace: a tremor move about 3 times a second, no long still gaps (the add-on's 1.6/s was refused)
            await sleep(0.07 + Math.random() * 0.11);
            if (Math.random() < 0.55) await hold.tremble();
            // a moment with no button readable (HUMAN redraws its frame) is not "full" (24 Dec: holds of 3 to 10 s
            // ended that way and were refused); 25 Dec: the old 25 s limit is twice the fill and was refused
            if (letGo((performance.now() - pressed) / 1000, DONE.test(label(holdButton())), !container(), 0)) break;
          }
          await idle(0.45, 0.9);                         // a person lets go a moment after it fills
        } finally {
          await hold.release();
          held.push(Math.round((performance.now() - pressed) / 100) / 10);
        }
        // the vendor's server answers after the release: the check goes away, or comes back with a fresh button
        const released = performance.now();
        let still: ReturnType<typeof stillBlocked> = 'new_puzzle';
        while ((performance.now() - released) / 1000 < 12) {
          await sleep(0.5);
          if (present()) {
            if ((performance.now() - released) / 1000 > 4 && !DONE.test(label(holdButton()))) break;   // refused
            continue;
          }
          still = stillBlocked();
          if (still !== 'new_puzzle') break;              // new_puzzle: the check is there, its button not drawn yet
        }
        const next = afterHold(held.length, still);
        if (next === 'retry') continue;
        end(next, next === 'solved' ? undefined : still === 'new_puzzle' ? 'hold_failed' : still, btn.box);
        return;
      }
    } finally {
      busy = false;
    }
  };
  ctx.onManual('presshold', present, () => go('button'));
  for (;;) {
    await sleep(1.0);
    if (busy || tries >= 1 || !ctx.cfg.auto || ctx.skipAuto('presshold')) continue;   // one encounter holds twice at most
    if (!document.getElementById('px-captcha')) continue;
    if (present()) await go('auto');
  }
}
