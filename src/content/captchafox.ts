// CaptchaFox, one-click mode: a checkbox that runs the provider's own proof in the page. The extension ticks the box
// like a hand and waits for the widget's own accepted state: the box checked AND its response field filled.
// No API call and no credits. A puzzle (slide, select, paint) is not solved: it is reported, never guessed.
import type { Ctx } from './main';
import { click, idle, shows, sleep } from '../lib/input';
import { deepAll } from '../lib/dom';

export function widgets(root: ParentNode = document): HTMLElement[] {
  return deepAll<HTMLElement>('[id^="cf-widget-"]', root).filter((w) => w.querySelector('.cf-checkbox[role="checkbox"]'));
}

export function parts(w: HTMLElement, doc: ParentNode = document) {
  const box = w.querySelector<HTMLElement>('.cf-checkbox[role="checkbox"]');
  const field = (w.closest('form') || doc).querySelector<HTMLInputElement>('[name="cf-captcha-response"]')
    || w.querySelector<HTMLInputElement>('[name="cf-captcha-response"]');
  return {
    box,
    checked: box?.getAttribute('aria-checked') === 'true',
    token: (field?.value || '').length > 0,
    // a puzzle opened over the page, beyond the tick
    puzzle: !!document.querySelector('[class*="cf-challenge"], [class*="cf-modal"], .cf-slider'),
  };
}

/** The verdict rule: accepted only when the box is checked and the token is in place. */
export const accepted = (p: { checked: boolean; token: boolean }) => p.checked && p.token;

export async function runCaptchaFox(ctx: Ctx) {
  const done = new WeakSet<HTMLElement>();
  let busy = false;
  const pending = () => widgets().find((x) => !done.has(x) && !accepted(parts(x)) && shows(x));
  const go = async (why: 'auto' | 'button') => {
    if (busy) return;
    const w = pending();
    if (!w) return;
    const { box } = parts(w);
    if (!box) return;
    busy = true;
    done.add(w);
    const t0 = performance.now();
    const secs = () => (performance.now() - t0) / 1000;
    try {
      const r = w.getBoundingClientRect();
      const may = await ctx.start('captchafox', why, { anchor: [r.left, r.top, r.width, r.height] });
      if (!may.ok) return;
      await idle(0.6, 1.4);
      await click(box);
      for (let i = 0; i < 180; i++) {
        await sleep(0.5);
        const p = parts(w);
        if (accepted(p)) { ctx.end('captchafox', 'solved', { rounds: 1, seconds: secs() }); return; }
        if (p.puzzle) { ctx.end('captchafox', 'failed', { reason: 'other_puzzle', seconds: secs() }); return; }
        if (i === 12 && !p.checked) await click(box);                      // the first click was not taken
      }
      ctx.end('captchafox', 'failed', { reason: 'timeout', seconds: secs() });
    } finally {
      busy = false;
    }
  };
  ctx.onManual('captchafox', () => !!pending(), () => go('button'));
  for (;;) {
    await sleep(1.0);
    if (busy || !ctx.cfg.auto || ctx.skipAuto('captchafox')) continue;
    if (pending()) await go('auto');
  }
}
