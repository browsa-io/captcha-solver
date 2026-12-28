// Shumei (FengkongCloud, 数美) slider, ported from Browsa's in-session solver. The widget draws in the page:
// `.shumei_captcha_wrapper` with `mode-slide` (the other modes are selects: reported as unsupported, never guessed),
// a 600x300-ish board (`shumei_captcha_loaded_img_bg`) with the hole, the piece's strip (`_img_fg`) and a bar with the
// knob `shumei_captcha_slide_btn`. The background and the piece (Shumei's own files) go to SliderGapTask; the strip
// starts at the board's left edge and moves with the knob. Shumei's server answers each attempt (fverify, riskLevel
// PASS / REJECT) and the bar turns `slide_success`: that state is the only thing counted as solved.
import type { Ctx } from './main';
import { report, solveTask } from '../lib/msg';
import { boxOf, idle, sleep, slide, visible } from '../lib/input';
import { providerScripts } from '../lib/origin';

const BUDGET_S = 75;
const TRIES = 4;
const WRAP = '.shumei_captcha_wrapper';

export function roots(doc: ParentNode = document): HTMLElement[] {
  return Array.from(doc.querySelectorAll<HTMLElement>(WRAP));
}
export const isSlide = (r: Element) => r.classList.contains('mode-slide');
/** "Hold the knob and drag it to the far right": a bar with no picture (no API call). */
export const isAuto = (r: Element) => r.classList.contains('mode-auto_slide');
const kindOf = (r: Element): 'smslide' | 'smauto' => (isAuto(r) ? 'smauto' : 'smslide');
export const passed = (r: Element) => !!r.querySelector('.shumei_captcha_slide_wrapper.slide_success, .shumei_captcha_slide_wrapper.select_success');
const q = <T extends HTMLElement = HTMLElement>(r: Element, s: string) => r.querySelector<T>(s);

/** The first widget on screen that has not passed (its knob is drawn). */
export function active(doc: ParentNode = document): HTMLElement | null {
  for (const r of roots(doc)) {
    if (passed(r)) continue;
    if (visible(q(r, '.shumei_captcha_slide_btn'))) return r;
  }
  return null;
}

const picKey = (r: Element) => {
  const src = q<HTMLImageElement>(r, 'img.shumei_captcha_loaded_img_bg')?.src;
  if (src) return src.slice(-40);
  // no picture in the bar mode: the knob's place tells the rounds apart
  return isAuto(r) && q(r, '.shumei_captcha_slide_btn') ? 'bar@' + Math.round(parseFloat(q(r, '.shumei_captcha_slide_btn')!.style.left || '0')) : '';
};

/** Auto-slide: the knob to the bar's right end, a little past it as a hand does. */
export async function toEndRound(r: HTMLElement): Promise<string> {
  const bar = q(r, '.shumei_captcha_slide_wrapper'), knob = q(r, '.shumei_captcha_slide_btn');
  if (!bar || !knob) return 'not_read';
  const bb = boxOf(bar), kb = boxOf(knob);
  await idle(0.3, 0.7);
  await slide(knob, Math.max(1, bb[0] + bb[2] - (kb[0] + kb[2]) + 2 + Math.random() * 4));
  return '';
}

async function slideRound(ctx: Ctx, r: HTMLElement, tried: number): Promise<string> {
  const bg = q<HTMLImageElement>(r, 'img.shumei_captcha_loaded_img_bg'), pc = q<HTMLImageElement>(r, 'img.shumei_captcha_loaded_img_fg');
  const knob = q(r, '.shumei_captcha_slide_btn');
  if (!bg || !pc || !knob || !bg.src || !pc.src) return 'not_read';
  const get = async (url: string) => { const x = await ctx.bg<{ ok: boolean; data?: string }>('fetchImage', { url, kind: 'smslide' }); return x && x.ok && x.data ? x.data : null; };
  const [b64bg, b64pc] = await Promise.all([get(bg.src), get(pc.src)]);
  if (!b64bg || !b64pc) return 'picture_fetch';
  const bgb = boxOf(bg), pcb = boxOf(pc);
  const res = await solveTask('smslide', { type: 'SliderGapTask', imageBackground: b64bg, imageSlice: b64pc,
    top: Math.round((pcb[1] - bgb[1]) * 100) / 100, bgCssWidth: bgb[2], sliceCssWidth: pcb[2], candidates: 3 });
  report('smslide', 'round', { n: tried + 1, error: res.errorCode || '' });
  if (res.errorId) return (res.errorCode || 'api').toLowerCase();
  const cands = (res.solution?.candidates || []) as Array<{ distance: number }>;
  const g = cands.length ? cands[Math.min(tried, cands.length - 1)].distance : Number(res.solution.distance);
  await idle(0.3, 0.7);
  await slide(knob, Math.max(1, g));
  return '';
}

async function solve(ctx: Ctx, r: HTMLElement): Promise<{ solved: boolean; reason: string; rounds: number }> {
  const t0 = performance.now();
  let rounds = 0, unread = 0, lastKey = '', lastAct = 0;
  const seen = new Map<string, number>();
  while ((performance.now() - t0) / 1000 < BUDGET_S) {
    if (!r.isConnected) return { solved: false, reason: 'gone', rounds };
    if (passed(r)) return { solved: true, reason: rounds ? 'solved' : 'no_puzzle', rounds };
    const key = picKey(r);
    if (!key) {                              // the picture is still loading
      if (++unread >= 20) return { solved: false, reason: 'not_read', rounds };
      await sleep(0.8);
      continue;
    }
    if (key === lastKey && performance.now() - lastAct < 4000) { await sleep(0.6); continue; }   // the verdict, or the next picture, is coming
    if (rounds >= TRIES) return { solved: false, reason: 'rejected', rounds };
    await idle(0.7, 1.4);                    // a person looks at the picture first
    rounds++;
    const tried = seen.get(key) || 0;
    // bar mode: to the end. If the server asks for a picture instead, that is another puzzle: reported, not guessed
    if (isAuto(r) && !key.startsWith('bar@')) return { solved: false, reason: 'other_puzzle', rounds: rounds - 1 };
    const why = key.startsWith('bar@') ? await toEndRound(r) : await slideRound(ctx, r, tried);
    lastKey = key;
    lastAct = performance.now();
    if (why) {
      rounds--;
      if (why !== 'not_read' && why !== 'picture_fetch' && why !== 'error_captcha_unsolvable') return { solved: false, reason: why, rounds };
      if (++unread >= 3) return { solved: false, reason: why, rounds };
      await sleep(1.5);
      continue;
    }
    seen.set(key, tried + 1);
    for (let i = 0; i < 12 && !passed(r); i++) await sleep(0.3);
    if (passed(r)) return { solved: true, reason: 'solved', rounds };
    await sleep(1.2);
  }
  return { solved: passed(r), reason: passed(r) ? 'solved' : 'timeout', rounds };
}

export async function runShumei(ctx: Ctx): Promise<void> {
  let busy = false;
  const done = new WeakSet<Element>();      // one automatic attempt per widget; the Solve button retries
  const go = async (why: 'auto' | 'button', r: HTMLElement | null = active()) => {
    if (busy || !r) return;
    busy = true;
    const t0 = performance.now();
    const anchor = boxOf(q(r, '.shumei_captcha_slide_wrapper') || r);
    try {
      // Shumei's own script (from Shumei's hosts), not a look-alike drawn by the page
      const kind = kindOf(r);
      const may = await ctx.start(kind, why, { verified: providerScripts('smslide'), anchor });
      if (!may.ok) return;
      if (!isSlide(r) && !isAuto(r)) { ctx.end(kind, 'unsupported', { reason: 'other_puzzle', anchor }); return; }
      const res = await solve(ctx, r);
      ctx.end(kind, res.solved ? 'solved' : 'failed', { reason: res.reason, rounds: res.rounds, seconds: (performance.now() - t0) / 1000, anchor });
    } finally {
      busy = false;
      done.add(r);
    }
  };
  const manualKind = (k: 'smslide' | 'smauto') => ctx.onManual(k, () => { const r = active(); return !!r && kindOf(r) === k; }, () => go('button'), () => { const r = active(); return r ? boxOf(q(r, '.shumei_captcha_slide_wrapper') || r) : null; });
  manualKind('smslide');
  manualKind('smauto');
  for (;;) {
    await sleep(1.0);
    if (busy || !ctx.cfg.auto || !document.querySelector(WRAP)) continue;
    const r = active();
    if (!r || done.has(r) || !(isSlide(r) || isAuto(r)) || ctx.skipAuto(kindOf(r))) continue;     // other modes: only the Solve button says "unsupported"
    await go('auto', r);
  }
}
