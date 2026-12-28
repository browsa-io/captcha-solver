// IconCaptcha (fabianwennink/IconCaptcha, self-hosted): a click on `.iconcaptcha-widget` loads a 320x50 strip of 5 to 8
// icons on `canvas.iconcaptcha-modal__body-icons`; the answer is the icon shown the fewest times. The strip goes to
// `IconCaptchaTask` (body = base64 PNG; solution {slot: 0-based, count}) and that slot is clicked. The widget's own
// state is the verdict: `iconcaptcha-success` (its server accepted the click) or `iconcaptcha-error` (new strip).
// WAITING ON THE API: the task type is being built; until it is live the call returns an error and the solve fails
// with the API's reason.
import type { Ctx } from './main';
import { report, solveTask, canvasData } from '../lib/msg';
import { boxOf, clickBox, click, idle, shows, sleep } from '../lib/input';

const W = 320, ICON = 30, TOP = 10, TRIES = 3, BUDGET_S = 60;

export const widgets = (doc: ParentNode = document) => Array.from(doc.querySelectorAll<HTMLElement>('.iconcaptcha-widget'));
export const passed = (w: Element) => w.classList.contains('iconcaptcha-success');
export function state(w: Element): 'success' | 'error' | 'challenge' | 'start' | 'loading' {
  if (w.classList.contains('iconcaptcha-success')) return 'success';
  if (w.classList.contains('iconcaptcha-error')) return 'error';
  if (w.querySelector('.iconcaptcha-modal__body-icons')) return w.querySelector('.captcha-loader') ? 'loading' : 'challenge';
  return w.classList.contains('iconcaptcha-init') ? 'start' : 'loading';
}

/** Slot i's left edge on the 320 px strip for n icons (the PHP generator's layout). */
export function slotX(n: number, i: number): number {
  const size = ({ 5: 50, 6: 40, 7: 30, 8: 20 } as Record<number, number>)[n];
  if (!size) return NaN;
  const off = Math.trunc((W / n - ICON) / 2), add = Math.trunc(W / n - size);
  return size * i + off + add * i;
}

/** The click point (CSS px) inside the strip's box for a slot, or null for an answer that does not fit. */
export function slotPoint(box: [number, number, number, number], slot: number, count: number, r: () => number = Math.random): [number, number] | null {
  if (!Number.isInteger(slot) || !Number.isInteger(count) || slot < 0 || slot >= count) return null;
  const x0 = slotX(count, slot);
  if (!Number.isFinite(x0)) return null;
  const k = box[2] / W;
  return [box[0] + k * (x0 + 8 + r() * (ICON - 16)), box[1] + box[3] * (0.35 + r() * 0.3)];
}

/** What to do with the API's reply: a click point, or the reason it cannot be used ('unread' = look again). */
export function pointFor(res: { errorId?: number; errorCode?: string; solution?: { slot?: unknown; count?: unknown } },
  box: [number, number, number, number], r: () => number = Math.random): { pt: [number, number] } | { why: string } {
  if (res.errorId) return { why: res.errorCode === 'ERROR_CAPTCHA_UNSOLVABLE' ? 'unread' : (res.errorCode || 'api').toLowerCase() };
  const pt = slotPoint(box, Number(res.solution?.slot), Number(res.solution?.count), r);
  return pt ? { pt } : { why: 'bad_answer' };
}

// self-hosted: "verified" means the page loads IconCaptcha's own script or style
const hasOwnAssets = () => [...Array.from(document.scripts).map((s) => s.src), ...Array.from(document.querySelectorAll<HTMLLinkElement>('link[rel=stylesheet]')).map((l) => l.href)]
  .some((u) => /iconcaptcha/i.test(u));

async function round(ctx: Ctx, w: HTMLElement): Promise<string> {
  const cv = w.querySelector<HTMLCanvasElement>('canvas.iconcaptcha-modal__body-icons');
  if (!cv) return 'unread';
  const b = boxOf(cv);
  if (b[2] < 50) return 'unread';
  const c = document.createElement('canvas');
  c.width = W; c.height = 50;
  c.getContext('2d')!.drawImage(cv, 0, 0, W, 50);
  const body = await canvasData(c);
  if (!body) return 'unread';
  await idle(1.1, 1.8);                                       // the widget ignores clicks in its first second
  const res = await solveTask('iconcaptcha', { type: 'IconCaptchaTask', body });
  report('iconcaptcha', 'round', { error: res.errorCode || '' });
  const a = pointFor(res, boxOf(cv));
  if ('why' in a) return a.why;
  await clickBox([a.pt[0] - 3, a.pt[1] - 3, 6, 6]);
  return 'acted';
}

async function solve(ctx: Ctx, w: HTMLElement): Promise<{ solved: boolean; reason: string; rounds: number }> {
  const t0 = performance.now();
  let rounds = 0, unread = 0, started = -99, acted = -99;
  while ((performance.now() - t0) / 1000 < BUDGET_S) {
    if (!w.isConnected) return { solved: false, reason: 'gone', rounds };
    const st = state(w);
    if (st === 'success') return { solved: true, reason: 'solved', rounds };
    const now = performance.now() / 1000;
    if (st === 'error' || st === 'loading' || now - acted < 1.5) { await sleep(0.5); continue; }
    if (st === 'start') {
      if (now - started > 6) { w.scrollIntoView({ block: 'center' }); await click(w); started = performance.now() / 1000; }
      await sleep(0.5);
      continue;
    }
    if (rounds >= TRIES) return { solved: false, reason: 'rejected', rounds };
    rounds++;
    const why = await round(ctx, w);
    acted = performance.now() / 1000;
    if (why === 'acted') continue;
    rounds--;
    if (why !== 'unread') return { solved: false, reason: why, rounds };
    if (++unread >= 3) return { solved: false, reason: 'not_read', rounds };
    await sleep(1.5);
  }
  return { solved: passed(w), reason: 'timeout', rounds };
}

export async function runIconCaptcha(ctx: Ctx) {
  let busy = false;
  const done = new WeakSet<Element>();
  const pending = () => widgets().find((w) => !passed(w) && shows(w));
  const go = async (why: 'auto' | 'button', w = pending()) => {
    if (busy || !w) return;
    busy = true;
    done.add(w);
    const t0 = performance.now();
    const anchor = boxOf(w);
    try {
      const may = await ctx.start('iconcaptcha', why, { verified: hasOwnAssets(), anchor });
      if (!may.ok) return;
      const r = await solve(ctx, w);
      ctx.end('iconcaptcha', r.solved ? 'solved' : 'failed', { reason: r.reason, rounds: r.rounds, seconds: (performance.now() - t0) / 1000, anchor });
    } finally {
      busy = false;
    }
  };
  ctx.onManual('iconcaptcha', () => !!pending(), () => go('button'), () => { const w = pending(); return w ? boxOf(w) : null; });
  for (;;) {
    await sleep(1.0);
    if (busy || !ctx.cfg.auto || ctx.skipAuto('iconcaptcha')) continue;
    const w = pending();
    if (w && !done.has(w)) await go('auto', w);
  }
}
