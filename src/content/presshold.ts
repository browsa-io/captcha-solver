// HUMAN's "Press & Hold" (store block pages and dialogs, "Robot or human?"), as Browsa's cloud browsers do it: the
// button sits in a frame inside a closed shadow root under #px-captcha, next to hidden decoys. It is pressed and
// held like a hand until its label says "completed", then released a moment later. The check refuses synthetic
// page events, so this needs Trusted input (the browser's debugger sends real pointer events); without it the
// notice says so. No API call and no credits; the vendor's server gives the verdict (the check goes away).
import type { Ctx } from './main';
import { holdAt, idle, sleep, visible } from '../lib/input';
import { deepAll, shadowOf } from '../lib/dom';
import { providerScripts } from '../lib/origin';
import { IS_FIREFOX } from '../lib/config';

const MAX_HOLD_S = 25;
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

export async function runPressHold(ctx: Ctx) {
  if (!ctx.isTop) return;
  let busy = false;
  let tries = 0;
  const go = async (why: 'auto' | 'button') => {
    if (busy) return;
    const btn = holdButton();
    if (!btn) return;
    busy = true;
    tries++;
    const t0 = performance.now();
    try {
      const may = await ctx.start('presshold', why, { verified: providerScripts('presshold'), anchor: btn.box });
      if (!may.ok) return;
      if (IS_FIREFOX) { ctx.end('presshold', 'unsupported', { reason: 'no_trusted', anchor: btn.box }); return; }
      await idle(0.6, 1.4);
      const [x, y, w, h] = btn.box;
      const px = Math.round(x + w * (0.4 + Math.random() * 0.2)), py = Math.round(y + h * (0.4 + Math.random() * 0.2));
      const hold = await holdAt(px, py);
      if (!hold.ok) { ctx.end('presshold', 'skipped', { reason: 'needs_trusted', anchor: btn.box }); return; }
      const held = performance.now();
      try {
        while ((performance.now() - held) / 1000 < MAX_HOLD_S) {
          await sleep(0.25 + Math.random() * 0.15);
          if (Math.random() < 0.6) await hold.tremble();
          // release when the bar is full or the check is gone; a moment with no button readable (HUMAN redraws its
          // frame) is not a reason to let go (24 Dec: holds of 3 to 10 s ended that way and were refused)
          const b = holdButton();
          if (!container() || (b && DONE.test(b.el.getAttribute('aria-label') || ''))) { await idle(0.45, 0.9); break; }
        }
      } finally {
        await hold.release();
      }
      for (let i = 0; i < 24; i++) {                    // the vendor's server answers after the release
        await sleep(0.5);
        if (present()) continue;
        const why = stillBlocked();
        if (why === 'new_puzzle') continue;             // the check is there, its button not drawn yet
        ctx.end('presshold', why ? 'failed' : 'solved', { reason: why || undefined, rounds: tries, seconds: (performance.now() - t0) / 1000 });
        return;
      }
      ctx.end('presshold', 'failed', { reason: 'hold_failed', rounds: tries, seconds: (performance.now() - t0) / 1000, anchor: btn.box });
    } finally {
      busy = false;
    }
  };
  ctx.onManual('presshold', present, () => go('button'));
  for (;;) {
    await sleep(1.0);
    if (busy || tries >= 2 || !ctx.cfg.auto || ctx.skipAuto('presshold')) continue;
    if (!document.getElementById('px-captcha')) continue;
    if (present()) await go('auto');
  }
}
