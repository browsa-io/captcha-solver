// DataDome's slider, in its own frame from captcha-delivery.com (path /captcha/). Live it is the "simple" slider
// (datadome.co, Dec 2026, as Browsa's in-session solver meets it): no picture, "Slide right to complete", the knob
// (.slider) goes to the target at the end of the track (.sliderTarget). Solved in the page: no API call, no credits.
// DataDome refuses script-made pointer events, so it needs Trusted input. DataDome's verdict: the page reloads, and
// the next page says (main.ts pagePassed): no captcha frame = solved, the frame again = refused.
// A frame that shows the block view before any slide ("You have been blocked", or t=bv in its address): DataDome
// refused the address, there is nothing to slide; reported as refused (address_refused), never as solved.
// The picture puzzle (a knob with no end target) has not been seen live: reported as unsupported, not guessed.
import type { Ctx } from './main';
import { bg, report } from '../lib/msg';
import { idle, sleep, slide, visible } from '../lib/input';
import { PROVIDER_FRAMES } from '../lib/origin';
import { planGlide } from '../lib/human';

export const isDataDomeFrame = (u: string) => PROVIDER_FRAMES.datadome!(u) && /\/captcha\//.test(u);

const TRIES = 2;
const VERDICT_S = 10;

export type DDState = { mode: 'slider'; knob: HTMLElement; target: HTMLElement } | { mode: 'puzzle' | 'block' } | null;

/** What this DataDome frame shows now. */
export function ddState(doc: Document = document, url: string = location.href, shown: (e: Element | null) => boolean = visible): DDState {
  const knob = doc.querySelector<HTMLElement>('.slider');
  if (/[?&]t=bv(&|$)/.test(url) || (!shown(knob) && /you have been blocked/i.test(doc.body?.innerText || doc.body?.textContent || ''))) return { mode: 'block' };
  if (!knob || !shown(knob)) return null;
  const target = doc.querySelector<HTMLElement>('.sliderTarget');
  return target && shown(target) ? { mode: 'slider', knob, target } : { mode: 'puzzle' };
}

/** DataDome answered the slide in the frame itself: an error state or the block view. */
const refusedHere = () => !!document.querySelector('.slider-error, .captcha-error') || ddState()?.mode === 'block';

export async function runDataDome(ctx: Ctx) {
  let busy = false;
  let tries = 0;
  let done = false;
  const go = async (why: 'auto' | 'button') => {
    const st = ddState();
    if (busy || done || !st) return;
    busy = true;
    const t0 = performance.now();
    try {
      // the block view right after our own slide is that slide's verdict, which the next page gives (pagePassed)
      if (st.mode === 'block' && (await bg<{ pending?: boolean }>('pending', { kind: 'datadome' }))?.pending) { done = true; return; }
      const may = await ctx.start('datadome', why, { verified: true });
      if (!may.ok) return;
      if (st.mode !== 'slider') {
        done = true;
        ctx.end('datadome', st.mode === 'block' ? 'failed' : 'unsupported', { reason: st.mode === 'block' ? 'address_refused' : 'other_puzzle', rounds: 0 });
        return;
      }
      tries++;
      const k = st.knob.getBoundingClientRect(), g = st.target.getBoundingClientRect();
      const dist = g.left + g.width / 2 - (k.left + k.width / 2);
      report('datadome', 'round', { n: tries });
      await idle(0.5, 1.2);
      await slide(st.knob, Math.max(5, dist), planGlide);
      // a pass reloads the page (this frame goes with it); a refusal shows here or reloads into the block view
      for (let i = 0; i < VERDICT_S * 2; i++) {
        await sleep(0.5);
        if (refusedHere()) { ctx.end('datadome', 'failed', { reason: 'address_refused', rounds: tries, seconds: (performance.now() - t0) / 1000 }); return; }
      }
      ctx.end('datadome', 'failed', { reason: 'timeout', rounds: tries, seconds: (performance.now() - t0) / 1000 });
    } finally {
      busy = false;
    }
  };
  ctx.onManual('datadome', () => !!ddState(), () => go('button'));
  for (;;) {
    await sleep(1.0);
    if (busy || done || tries >= TRIES || !ctx.cfg.auto || ctx.skipAuto('datadome')) continue;
    if (ddState()) await go('auto');
  }
}
